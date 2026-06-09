from flask import Blueprint, jsonify
from app import db
from app.models import Report, User, Category
from sqlalchemy import func
from datetime import datetime
from dateutil.relativedelta import relativedelta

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
        monthly_trends = []
        month_start = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        for offset in range(5, -1, -1):
            start = month_start - relativedelta(months=offset)
            end = start + relativedelta(months=1)
            count = Report.query.filter(Report.created_at >= start, Report.created_at < end).count()
            monthly_trends.append({'month': start.strftime('%b %Y'), 'count': count})
        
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
            'active_citizens': db.session.query(Report.reporter_phone).distinct().count(),
            'by_status': by_status,
            'monthly_trends': monthly_trends,
            'by_category': by_category
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
