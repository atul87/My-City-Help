from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app import db
from app.models import User, Report

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/login', methods=['POST'])
def admin_login():
    """Admin login"""
    try:
        data = request.get_json()
        
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': 'Username and password are required'}), 400
        
        # Find admin user (username can be 'admin' or phone)
        user = User.query.filter(
            db.or_(User.phone == username, User.name == username)
        ).filter_by(role='admin').first()
        
        if not user or not user.check_password(password):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Generate token
        token = create_access_token(identity=user.id)
        
        return jsonify({
            'token': token,
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/reports', methods=['GET'])
@jwt_required()
def get_admin_reports():
    """Get all reports for admin dashboard"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'admin':
            return jsonify({'error': 'Unauthorized'}), 403
        
        status = request.args.get('status')
        search = request.args.get('search', '')
        
        query = Report.query
        
        if status:
            query = query.filter_by(status=status)
        
        if search:
            query = query.filter(
                db.or_(
                    Report.tracking_id.ilike(f'%{search}%'),
                    Report.title.ilike(f'%{search}%')
                )
            )
        
        reports = query.order_by(Report.created_at.desc()).limit(100).all()
        
        return jsonify({
            'reports': [r.to_dict(include_history=True) for r in reports]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
