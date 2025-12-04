from flask import Blueprint, jsonify
from app import db
from app.models import Category, Reward, Badge

categories_bp = Blueprint('categories', __name__)

@categories_bp.route('/categories', methods=['GET'])
def get_categories():
    """Get all active categories"""
    try:
        categories = Category.query.filter_by(active=True).all()
        return jsonify({
            'categories': [c.to_dict() for c in categories]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@categories_bp.route('/rewards', methods=['GET'])
def get_rewards():
    """Get all available rewards"""
    try:
        rewards = Reward.query.filter_by(available=True).all()
        return jsonify({
            'rewards': [r.to_dict() for r in rewards]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@categories_bp.route('/badges', methods=['GET'])
def get_badges():
    """Get all badges"""
    try:
        badges = Badge.query.all()
        return jsonify({
            'badges': [b.to_dict() for b in badges]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
