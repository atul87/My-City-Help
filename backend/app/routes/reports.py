from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from app import db
from app.models import Report, ReportHistory, Category, User, PointsTransaction, Upvote
from app.utils.badge_service import check_and_award_badges
from app.utils.audit_service import log_audit
from app.utils.gemini_service import analyze_report_text
from datetime import datetime, timezone
import os
import uuid
from math import asin, cos, radians, sin, sqrt

reports_bp = Blueprint("reports", __name__)

CATEGORY_KEYWORDS = {
    "pothole": ["pothole", "road", "hole", "gaddha", "crack", "asphalt"],
    "street light": ["light", "lamp", "bulb", "flicker", "dark", "streetlight"],
    "garbage": ["garbage", "trash", "waste", "dump", "sanitation", "kachra"],
    "water leakage": ["leak", "water", "pipe", "seep", "drain", "tap"],
    "illegal dumping": ["dumping", "illegal", "litter"],
    "tree": ["tree", "branch", "green", "park"],
}

PRIORITY_KEYWORDS = {
    "Critical": ["emergency", "critical", "life-threatening", "fire", "injured", "accident"],
    "High": ["urgent", "dangerous", "severe", "flooding", "blocked"],
    "Medium": ["broken", "leak", "overflow", "smell"],
}


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in current_app.config["ALLOWED_EXTENSIONS"]
    )


def generate_tracking_id():
    """Generate unique tracking ID"""
    year = datetime.now().year
    count = (
        Report.query.filter(
            Report.tracking_id.like(f'{current_app.config["REPORT_PREFIX"]}-{year}-%')
        ).count()
        + 1
    )
    return f'{current_app.config["REPORT_PREFIX"]}-{year}-{str(count).zfill(3)}'


def calculate_distance_meters(lat1, lng1, lat2, lng2):
    """Calculate approximate distance between two coordinates."""
    if None in (lat1, lng1, lat2, lng2):
        return None
    earth_radius = 6371000
    lat_delta = radians(lat2 - lat1)
    lng_delta = radians(lng2 - lng1)
    value = (
        sin(lat_delta / 2) ** 2
        + cos(radians(lat1)) * cos(radians(lat2)) * sin(lng_delta / 2) ** 2
    )
    return round(earth_radius * 2 * asin(sqrt(value)))


def _keyword_category_suggestion(description):
    description_lower = description.lower()
    for cat_name, kwlist in CATEGORY_KEYWORDS.items():
        if any(kw in description_lower for kw in kwlist):
            cat = Category.query.filter(
                Category.name_en.ilike(f"%{cat_name}%")
                | Category.name_hi.ilike(f"%{cat_name}%")
            ).first()
            if cat:
                return {
                    "id": cat.id,
                    "name": {"en": cat.name_en, "hi": cat.name_hi},
                }
    return None


def _keyword_priority_suggestion(description):
    description_lower = description.lower()
    for priority, words in PRIORITY_KEYWORDS.items():
        if any(w in description_lower for w in words):
            return priority
    return None


@reports_bp.route("", methods=["GET"])
def get_reports():
    """Get all reports with pagination and filtering"""
    try:
        page = request.args.get("page", 1, type=int)
        limit = min(
            request.args.get("limit", 20, type=int), current_app.config["MAX_PAGE_SIZE"]
        )
        status = request.args.get("status")
        category_id = request.args.get("category_id", type=int)

        query = Report.query

        if status:
            query = query.filter_by(status=status)
        if category_id:
            query = query.filter_by(category_id=category_id)

        query = query.order_by(Report.created_at.desc())

        reports = query.offset((max(page, 1) - 1) * limit).limit(limit).all()

        return (
            jsonify(
                {
                    "reports": [r.to_dict() for r in reports],
                    "page": max(page, 1),
                    "limit": limit,
                    "total": query.count(),
                }
            ),
            200,
        )

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/<tracking_id>", methods=["GET"])
def get_report(tracking_id):
    """Get specific report by tracking ID"""
    try:
        report = Report.query.filter_by(tracking_id=tracking_id).first()

        if not report:
            return jsonify({"error": "Report not found"}), 404

        return jsonify({"report": report.to_dict(include_history=True)}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@reports_bp.route("", methods=["POST"])
def create_report():
    """Create a new report"""
    try:
        if request.content_type and "multipart/form-data" in request.content_type:
            data = request.form.to_dict()
        else:
            data = request.get_json(silent=True) or {}

        required_fields = [
            "category",
            "title",
            "description",
            "priority",
            "address",
            "reporter_name",
            "reporter_phone",
        ]
        for field in required_fields:
            if not data.get(field):
                return jsonify({"error": f"{field} is required"}), 400

        category = db.session.get(Category, int(data["category"]))
        if not category or not category.active:
            return jsonify({"error": "Invalid category"}), 400

        allowed_priorities = {"Low", "Medium", "High", "Critical"}
        if data["priority"] not in allowed_priorities:
            return jsonify({"error": "Invalid priority"}), 400

        photo_url = None
        if "photo" in request.files:
            file = request.files["photo"]
            if file and file.filename and not allowed_file(file.filename):
                return jsonify({"error": "Unsupported photo type"}), 400
            if file and file.filename:
                filename = f"{uuid.uuid4().hex}_{secure_filename(file.filename)}"
                filepath = os.path.join(current_app.config["UPLOAD_FOLDER"], filename)
                file.save(filepath)
                photo_url = f"/static/uploads/{filename}"

        report = Report(
            tracking_id=generate_tracking_id(),
            category_id=int(data["category"]),
            title=data["title"],
            description=data["description"],
            priority=data["priority"],
            address=data["address"],
            latitude=float(data.get("latitude")) if data.get("latitude") else None,
            longitude=float(data.get("longitude")) if data.get("longitude") else None,
            reporter_name=data["reporter_name"],
            reporter_phone=data["reporter_phone"],
            reporter_email=data.get("reporter_email"),
            photo_url=photo_url,
            status="Submitted",
        )

        try:
            from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity

            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
            if user_id:
                report.user_id = int(user_id)
        except Exception:
            pass

        db.session.add(report)

        history = ReportHistory(
            report=report, status="Submitted", notes="Report received"
        )
        db.session.add(history)
        db.session.flush()

        points_earned = 10
        if report.user_id:
            user = db.session.get(User, report.user_id)
            if user:
                user.points += points_earned
                user.calculate_level()
                db.session.add(
                    PointsTransaction(
                        user_id=user.id,
                        points=points_earned,
                        reason="Report submitted",
                        report_id=report.id,
                    )
                )

        new_badges = []
        if report.user_id:
            new_badges = check_and_award_badges(report.user_id)

        db.session.commit()

        return (
            jsonify(
                {
                    "report": report.to_dict(),
                    "points_earned": points_earned if report.user_id else 0,
                    "new_badges": new_badges,
                }
            ),
            201,
        )

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/<int:report_id>/upvote", methods=["POST"])
@jwt_required()
def upvote_report(report_id):
    """Upvote a report"""
    try:
        user_id = int(get_jwt_identity())
        report = db.session.get(Report, report_id)

        if not report:
            return jsonify({"error": "Report not found"}), 404

        existing = Upvote.query.filter_by(report_id=report_id, user_id=user_id).first()
        if existing:
            return jsonify({"error": "Already upvoted"}), 400

        upvote = Upvote(report_id=report_id, user_id=user_id)
        db.session.add(upvote)

        report.upvotes += 1
        db.session.commit()

        return jsonify({"success": True, "upvotes": report.upvotes}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/analyze", methods=["POST"])
def analyze_report():
    """AI + keyword analysis: category, priority, nearby duplicates."""
    try:
        data = request.get_json(silent=True) or {}
        description = (data.get("description") or "").strip()
        lat = data.get("latitude")
        lng = data.get("longitude")

        if len(description) < 5:
            return jsonify({"error": "Description too short"}), 400

        categories = Category.query.filter_by(active=True).all()
        suggestion = None
        suggested_priority = None
        ai_source = "keywords"

        gemini_result = analyze_report_text(description, categories)
        if gemini_result:
            ai_source = "gemini"
            if gemini_result.get("category_id"):
                cat = db.session.get(Category, gemini_result["category_id"])
                if cat:
                    suggestion = {
                        "id": cat.id,
                        "name": {"en": cat.name_en, "hi": cat.name_hi},
                    }
            suggested_priority = gemini_result.get("priority")

        if not suggestion:
            suggestion = _keyword_category_suggestion(description)

        if not suggested_priority:
            suggested_priority = _keyword_priority_suggestion(description)

        nearby = []
        if lat is not None and lng is not None:
            for r in Report.query.all():
                if r.latitude is None or r.longitude is None:
                    continue
                dist = calculate_distance_meters(
                    float(lat), float(lng), float(r.latitude), float(r.longitude)
                )
                if dist is not None and dist <= 200:
                    nearby.append(
                        {
                            "id": r.id,
                            "tracking_id": r.tracking_id,
                            "title": r.title,
                            "distance_m": dist,
                            "distance": dist,
                            "created_at": r.created_at.isoformat() if r.created_at else None,
                            "status": r.status,
                        }
                    )

        return jsonify({
            "suggested_category": suggestion,
            "suggested_priority": suggested_priority,
            "nearby_reports": nearby,
            "duplicates": nearby,
            "ai_source": ai_source,
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/<int:report_id>/status", methods=["PUT"])
@jwt_required()
def update_report_status(report_id):
    """Update report status (admin only)"""
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)

        if not user or user.role != "admin":
            return jsonify({"error": "Unauthorized"}), 403

        data = request.get_json(silent=True) or {}
        new_status = data.get("status")
        notes = data.get("notes", "Status updated")

        if not new_status:
            return jsonify({"error": "Status is required"}), 400
        if new_status not in {"Submitted", "In-Progress", "Resolved", "Rejected"}:
            return jsonify({"error": "Invalid status"}), 400

        report = db.session.get(Report, report_id)
        if not report:
            return jsonify({"error": "Report not found"}), 404

        old_status = report.status
        report.status = new_status

        if new_status == "Resolved" and old_status != "Resolved":
            report.resolved_at = datetime.now(timezone.utc)

            if report.user_id:
                reporter = db.session.get(User, report.user_id)
                if reporter:
                    reporter.points += 25
                    reporter.calculate_level()
                    db.session.add(
                        PointsTransaction(
                            user_id=reporter.id,
                            points=25,
                            reason="Report resolved",
                            report_id=report.id,
                        )
                    )
        elif new_status != "Resolved":
            report.resolved_at = None

        history = ReportHistory(
            report_id=report.id, status=new_status, notes=notes, changed_by=user_id
        )
        db.session.add(history)

        log_audit(
            "status_change",
            user_id=user_id,
            target_type="report",
            target_id=report.id,
            details={
                "tracking_id": report.tracking_id,
                "from": old_status,
                "to": new_status,
                "notes": notes,
            },
        )

        new_badges = []
        if report.user_id:
            new_badges = check_and_award_badges(report.user_id)

        db.session.commit()

        return (
            jsonify({
                "success": True,
                "report": report.to_dict(include_history=True),
                "new_badges": new_badges,
            }),
            200,
        )

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@reports_bp.route("/<int:report_id>/history", methods=["GET"])
def get_report_history(report_id):
    """Get report status history"""
    try:
        report = db.session.get(Report, report_id)

        if not report:
            return jsonify({"error": "Report not found"}), 404

        history = [h.to_dict() for h in report.history.all()]

        return jsonify({"history": history}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500
