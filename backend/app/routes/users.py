from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import User, PointsTransaction, UserBadge, Badge

users_bp = Blueprint('users', __name__)


@users_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Get current user profile (alias for /api/auth/me)"""
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({'user': user.to_dict()}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@users_bp.route('/<phone>/points', methods=['GET'])
def get_user_points(phone):
    """Get user points and level"""
    try:
        user = User.query.filter_by(phone=phone).first()
        
        if not user:
            return jsonify({
                'points': {'total_points': 0, 'level_name': 'New Citizen'}
            }), 200
        
        return jsonify({
            'points': {
                'total_points': user.points,
                'level_name': user.level
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@users_bp.route('/<int:user_id>/badges', methods=['GET'])
@jwt_required()
def get_user_badges(user_id):
    """Get user's earned badges"""
    try:
        current_user_id = int(get_jwt_identity())
        
        # Users can only view their own badges
        if current_user_id != user_id:
            # Unless admin
            current_user = db.session.get(User, current_user_id)
            if not current_user or current_user.role != 'admin':
                return jsonify({'error': 'Unauthorized'}), 403
        
        user = db.session.get(User, user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        badges = [ub.to_dict() for ub in user.badges.all()]
        
        return jsonify({'badges': badges}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@users_bp.route('/<int:user_id>/reports', methods=['GET'])
@jwt_required()
def get_user_reports(user_id):
    """Get user's reports"""
    try:
        current_user_id = int(get_jwt_identity())
        
        # Users can only view their own reports
        if current_user_id != user_id:
            current_user = db.session.get(User, current_user_id)
            if not current_user or current_user.role != 'admin':
                return jsonify({'error': 'Unauthorized'}), 403
        
        user = db.session.get(User, user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        reports = [r.to_dict() for r in user.reports.all()]
        
        return jsonify({'reports': reports}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
