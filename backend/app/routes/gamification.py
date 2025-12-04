from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import User, Reward, RewardRedemption

gamification_bp = Blueprint('gamification', __name__)

@gamification_bp.route('/rewards/<int:reward_id>/redeem', methods=['POST'])
@jwt_required()
def redeem_reward(reward_id):
    """Redeem a reward"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        reward = Reward.query.get(reward_id)
        if not reward or not reward.available:
            return jsonify({'error': 'Reward not available'}), 404
        
        # Check if user has enough points
        if user.points < reward.points_cost:
            return jsonify({'error': 'Insufficient points'}), 400
        
        # Deduct points
        user.points -= reward.points_cost
        user.calculate_level()
        
        # Create redemption record
        redemption = RewardRedemption(
            user_id=user.id,
            reward_id=reward.id,
            status='pending'
        )
        db.session.add(redemption)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Successfully redeemed {reward.title_en}',
            'points_remaining': user.points
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@gamification_bp.route('/leaderboard', methods=['GET'])
def get_leaderboard():
    """Get top users leaderboard"""
    try:
        limit = min(request.args.get('limit', 10, type=int), 100)
        
        users = User.query.filter_by(role='user')\
            .order_by(User.points.desc())\
            .limit(limit).all()
        
        leaderboard = []
        for idx, user in enumerate(users, 1):
            leaderboard.append({
                'rank': idx,
                'name': user.name,
                'points': user.points,
                'level': user.level
            })
        
        return jsonify({'leaderboard': leaderboard}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
