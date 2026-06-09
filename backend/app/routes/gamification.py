from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from app.models import User, Reward, RewardRedemption, PointsTransaction, Badge
from app.utils.audit_service import log_audit

gamification_bp = Blueprint('gamification', __name__)


@gamification_bp.route('/rewards', methods=['GET'])
def get_rewards():
    """Get all available rewards"""
    try:
        rewards = Reward.query.filter_by(available=True).all()
        return jsonify({
            'rewards': [r.to_dict() for r in rewards]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@gamification_bp.route('/badges', methods=['GET'])
def get_badges():
    """Get all badge definitions"""
    try:
        badges = Badge.query.all()
        return jsonify({
            'badges': [b.to_dict() for b in badges]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@gamification_bp.route('/rewards/<int:reward_id>/redeem', methods=['POST'])
@jwt_required()
def redeem_reward(reward_id):
    """Redeem a reward"""
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        reward = db.session.get(Reward, reward_id)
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
        db.session.add(PointsTransaction(
            user_id=user.id,
            points=-reward.points_cost,
            reason=f'Redeemed {reward.title_en}'
        ))

        log_audit(
            'reward_redeem',
            user_id=user.id,
            target_type='reward',
            target_id=reward.id,
            details={'reward': reward.title_en, 'points': reward.points_cost},
        )
        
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


@gamification_bp.route('/gamification/stats', methods=['GET'])
@jwt_required()
def get_gamification_stats():
    """Get current user's gamification stats"""
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        badges = [ub.to_dict() for ub in user.badges.all()]
        redemptions = [rd.to_dict() for rd in user.redemptions.all()]
        
        return jsonify({
            'points': user.points,
            'level': user.level,
            'badges': badges,
            'redemptions': redemptions
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
