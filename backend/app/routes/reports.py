from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from app import db
from app.models import Report, ReportHistory, Category, User, PointsTransaction, Upvote
from datetime import datetime
import os
import uuid

reports_bp = Blueprint('reports', __name__)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in current_app.config['ALLOWED_EXTENSIONS']

def generate_tracking_id():
    """Generate unique tracking ID"""
    year = datetime.now().year
    count = Report.query.filter(Report.tracking_id.like(f'{current_app.config["REPORT_PREFIX"]}-{year}-%')).count() + 1
    return f'{current_app.config["REPORT_PREFIX"]}-{year}-{str(count).zfill(3)}'

@reports_bp.route('', methods=['GET'])
def get_reports():
    """Get all reports with pagination and filtering"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = min(request.args.get('limit', 20, type=int), current_app.config['MAX_PAGE_SIZE'])
        status = request.args.get('status')
        category_id = request.args.get('category_id', type=int)
        
        query = Report.query
        
        if status:
            query = query.filter_by(status=status)
        if category_id:
            query = query.filter_by(category_id=category_id)
        
        query = query.order_by(Report.created_at.desc())
        
        reports = query.limit(limit).all()
        
        return jsonify({
            'reports': [r.to_dict() for r in reports]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/<tracking_id>', methods=['GET'])
def get_report(tracking_id):
    """Get specific report by tracking ID"""
    try:
        report = Report.query.filter_by(tracking_id=tracking_id).first()
        
        if not report:
            return jsonify({'error': 'Report not found'}), 404
        
        return jsonify({'report': report.to_dict(include_history=True)}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_bp.route('', methods=['POST'])
def create_report():
    """Create a new report"""
    try:
        # Handle multipart/form-data for file upload
        if request.content_type and 'multipart/form-data' in request.content_type:
            data = request.form.to_dict()
        else:
            data = request.get_json()
        
        # Validation
        required_fields = ['category', 'title', 'description', 'priority', 'address', 'reporter_name', 'reporter_phone']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Handle file upload
        photo_url = None
        if 'photo' in request.files:
            file = request.files['photo']
            if file and file.filename and allowed_file(file.filename):
                filename = f"{uuid.uuid4().hex}_{secure_filename(file.filename)}"
                filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
                file.save(filepath)
                photo_url = f"/static/uploads/{filename}"
        
        # Create report
        report = Report(
            tracking_id=generate_tracking_id(),
            category_id=int(data['category']),
            title=data['title'],
            description=data['description'],
            priority=data['priority'],
            address=data['address'],
            latitude=float(data.get('latitude')) if data.get('latitude') else None,
            longitude=float(data.get('longitude')) if data.get('longitude') else None,
            reporter_name=data['reporter_name'],
            reporter_phone=data['reporter_phone'],
            reporter_email=data.get('reporter_email'),
            photo_url=photo_url,
            status='Submitted'
        )
        
        # Check if user is logged in
        # Note: We make this optional - reports can be anonymous
        try:
            from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
            verify_jwt_in_request(optional=True)
            user_id = get_jwt_identity()
            if user_id:
                report.user_id = user_id
        except:
            pass
        
        db.session.add(report)
        
        # Add history entry
        history = ReportHistory(
            report=report,
            status='Submitted',
            notes='Report received'
        )
        db.session.add(history)
        
        # Award points if user is logged in
        points_earned = 10
        if report.user_id:
            user = User.query.get(report.user_id)
            if user:
                user.points += points_earned
                user.calculate_level()
                
                # Record transaction
                transaction = PointsTransaction(
                    user_id=user.id,
                    points=points_earned,
                    reason='Report submitted',
                    report_id=report.id
                )
                db.session.add(transaction)
        
        db.session.commit()
        
        return jsonify({
            'report': report.to_dict(),
            'points_earned': points_earned if report.user_id else 0
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/<int:report_id>/upvote', methods=['POST'])
@jwt_required()
def upvote_report(report_id):
    """Upvote a report"""
    try:
        user_id = get_jwt_identity()
        report = Report.query.get(report_id)
        
        if not report:
            return jsonify({'error': 'Report not found'}), 404
        
        # Check if already upvoted
        existing = Upvote.query.filter_by(report_id=report_id, user_id=user_id).first()
        if existing:
            return jsonify({'error': 'Already upvoted'}), 400
        
        # Add upvote
        upvote = Upvote(report_id=report_id, user_id=user_id)
        db.session.add(upvote)
        
        report.upvotes += 1
        db.session.commit()
        
        return jsonify({
            'success': True,
            'upvotes': report.upvotes
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/analyze', methods=['POST'])
def analyze_report():
    """AI analysis for categorization and duplicate detection"""
    try:
        data = request.get_json()
        
        # Mock AI analysis - in production, integrate with actual AI service
        category_id = data.get('category_id')
        
        # Find potential duplicates based on category and recent reports
        duplicates = []
        if category_id:
            recent_reports = Report.query.filter_by(category_id=category_id)\
                .order_by(Report.created_at.desc()).limit(5).all()
            duplicates = [r.to_dict() for r in recent_reports]
        
        return jsonify({
            'suggested_category': None,  # AI would suggest category
            'duplicates': duplicates
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/<int:report_id>/status', methods=['PUT'])
@jwt_required()
def update_report_status(report_id):
    """Update report status (admin only)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'admin':
            return jsonify({'error': 'Unauthorized'}), 403
        
        data = request.get_json()
        new_status = data.get('status')
        notes = data.get('notes', 'Status updated')
        
        if not new_status:
            return jsonify({'error': 'Status is required'}), 400
        
        report = Report.query.get(report_id)
        if not report:
            return jsonify({'error': 'Report not found'}), 404
        
        # Update status
        old_status = report.status
        report.status = new_status
        
        if new_status == 'Resolved':
            report.resolved_at = datetime.utcnow()
            
            # Award resolution points to reporter
            if report.user_id:
                reporter = User.query.get(report.user_id)
                if reporter:
                    reporter.points += 25
                    reporter.calculate_level()
                    
                    transaction = PointsTransaction(
                        user_id=reporter.id,
                        points=25,
                        reason='Report resolved',
                        report_id=report.id
                    )
                    db.session.add(transaction)
        
        # Add history
        history = ReportHistory(
            report_id=report.id,
            status=new_status,
            notes=notes,
            changed_by=user_id
        )
        db.session.add(history)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'report': report.to_dict(include_history=True)
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@reports_bp.route('/<int:report_id>/history', methods=['GET'])
def get_report_history(report_id):
    """Get report status history"""
    try:
        report = Report.query.get(report_id)
        
        if not report:
            return jsonify({'error': 'Report not found'}), 404
        
        history = [h.to_dict() for h in report.history.all()]
        
        return jsonify({'history': history}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
