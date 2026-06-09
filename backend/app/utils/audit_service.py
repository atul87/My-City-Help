"""Audit trail service for admin and civic actions."""

import json

from flask import has_request_context, request

from app import db
from app.models import AuditLog


def log_audit(action, user_id=None, target_type=None, target_id=None, details=None):
    """Record an audit log entry. Caller should commit the session."""
    ip_address = None
    if has_request_context():
        ip_address = request.headers.get('X-Forwarded-For', request.remote_addr)

    entry = AuditLog(
        action=action,
        user_id=user_id,
        target_type=target_type,
        target_id=target_id,
        details=json.dumps(details) if details is not None else None,
        ip_address=ip_address,
    )
    db.session.add(entry)
    return entry
