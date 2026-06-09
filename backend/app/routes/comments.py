from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from app import db
from app.models import Comment, Report, User
from app.utils.auth import current_user_id


comments_bp = Blueprint('comments', __name__)


@comments_bp.route('/reports/<int:report_id>/comments', methods=['GET'])
def get_comments(report_id):
    report = db.session.get(Report, report_id)
    if not report:
        return jsonify({'error': 'Report not found'}), 404
    comments = report.comments.order_by(Comment.created_at.asc()).all()
    return jsonify({'comments': [comment.to_dict() for comment in comments]}), 200


@comments_bp.route('/reports/<int:report_id>/comments', methods=['POST'])
@jwt_required()
def add_comment(report_id):
    report = db.session.get(Report, report_id)
    user = db.session.get(User, current_user_id())
    if not report:
        return jsonify({'error': 'Report not found'}), 404
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json(silent=True) or {}
    content = (data.get('content') or '').strip()
    if len(content) < 2 or len(content) > 1000:
        return jsonify({'error': 'Comment must be between 2 and 1000 characters'}), 400

    comment = Comment(report_id=report.id, user_id=user.id, content=content)
    db.session.add(comment)
    db.session.commit()
    return jsonify({'comment': comment.to_dict()}), 201
