"""Report export routes — CSV and PDF."""

import csv
import io
from datetime import datetime, timezone

from flask import Blueprint, Response, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app import db
from app.models import Report, User
from app.utils.audit_service import log_audit

export_bp = Blueprint('export', __name__)


def _require_admin():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user or user.role != 'admin':
        return None, (jsonify({'error': 'Unauthorized'}), 403)
    return user, None


def _filtered_reports():
    query = Report.query
    status = request.args.get('status')
    if status:
        query = query.filter_by(status=status)
    return query.order_by(Report.created_at.desc()).all()


@export_bp.route('/reports/export', methods=['GET'])
@jwt_required()
def export_reports():
    """Export reports as CSV or PDF (admin only)."""
    admin, error = _require_admin()
    if error:
        return error

    fmt = (request.args.get('format') or 'csv').lower()
    reports = _filtered_reports()

    log_audit(
        'export_reports',
        user_id=admin.id,
        target_type='report',
        details={'format': fmt, 'count': len(reports)},
    )
    db.session.commit()

    if fmt == 'csv':
        return _export_csv(reports)
    if fmt == 'pdf':
        return _export_pdf(reports)
    return jsonify({'error': 'Unsupported format. Use csv or pdf.'}), 400


def _export_csv(reports):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        'Tracking ID', 'Title', 'Category', 'Status', 'Priority',
        'Address', 'Reporter', 'Phone', 'Upvotes', 'Created At',
    ])
    for report in reports:
        category = report.category.name_en if report.category else ''
        writer.writerow([
            report.tracking_id,
            report.title,
            category,
            report.status,
            report.priority,
            report.address,
            report.reporter_name,
            report.reporter_phone,
            report.upvotes,
            report.created_at.isoformat() if report.created_at else '',
        ])

    data = output.getvalue()
    filename = f'kanpur_reports_{datetime.now(timezone.utc).strftime("%Y%m%d")}.csv'
    return Response(
        data,
        mimetype='text/csv',
        headers={'Content-Disposition': f'attachment; filename={filename}'},
    )


def _export_pdf(reports):
    from fpdf import FPDF

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    pdf.set_font('Helvetica', 'B', 16)
    pdf.cell(0, 10, 'Kanpur Civic Portal - Reports Summary', new_x='LMARGIN', new_y='NEXT')
    pdf.set_font('Helvetica', '', 10)
    pdf.cell(0, 8, f'Generated: {datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")}', new_x='LMARGIN', new_y='NEXT')
    pdf.cell(0, 8, f'Total reports: {len(reports)}', new_x='LMARGIN', new_y='NEXT')
    pdf.ln(4)

    for report in reports:
        category = report.category.name_en if report.category else 'N/A'
        pdf.set_font('Helvetica', 'B', 11)
        pdf.cell(0, 7, f'{report.tracking_id} - {report.title[:80]}', new_x='LMARGIN', new_y='NEXT')
        pdf.set_font('Helvetica', '', 9)
        pdf.multi_cell(
            0, 5,
            f'Category: {category} | Status: {report.status} | Priority: {report.priority}\n'
            f'Address: {report.address[:120]}\n'
            f'Reporter: {report.reporter_name} ({report.reporter_phone})\n'
            f'Upvotes: {report.upvotes} | Created: {report.created_at}',
        )
        pdf.ln(2)

    pdf_bytes = pdf.output()
    filename = f'kanpur_reports_{datetime.now(timezone.utc).strftime("%Y%m%d")}.pdf'
    return Response(
        pdf_bytes,
        mimetype='application/pdf',
        headers={'Content-Disposition': f'attachment; filename={filename}'},
    )
