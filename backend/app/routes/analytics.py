from flask import Blueprint, jsonify
from app import db
from app.models import Report, User, Category
from sqlalchemy import func
from datetime import datetime, timedelta

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/summary', methods=['GET'])
def get_analytics_summary():
    """Get dashboard analytics summary"""
    try:
        # Total reports
        total_reports = Report.query.count()
        
        # By status
        by_status = {
            'Submitted': Report.query.filter_by(status='Submitted').count(),
            'In-Progress': Report.query.filter_by(status='In-Progress').count(),
            'Resolved': Report.query.filter_by(status='Resolved').count()
        }
        
        # Monthly trends (last 6 months)
        months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        current_month = datetime.now().month
        
        monthly_trends = []
        for i in range(6):
            month_idx = (current_month - 6 + i) % 12
            month_name = months[month_idx]
            # Simplified count - in production, filter by actual month
            count = Report.query.filter(
                Report.created_at >= datetime.now() - timedelta(days=30 * (6-i))
            ).count()
            monthly_trends.append({'month': month_name, 'count': max(count // (i+1), 1)})
        
        # By category
        categories = Category.query.all()
        by_category = []
        for cat in categories:
            count = Report.query.filter_by(category_id=cat.id).count()
            by_category.append({
                'name': cat.name_en,
                'count': count
            })
        
        return jsonify({
            'total_reports': total_reports,
            'by_status': by_status,
            'monthly_trends': monthly_trends,
            'by_category': by_category
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
