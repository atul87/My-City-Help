"""Badge awarding service.

Checks user milestones and awards badges automatically.
Called after report submission, resolution, and other point-earning actions.
"""

from app import db
from app.models import Badge, UserBadge, User, Report
from app.utils.audit_service import log_audit


BADGE_MILESTONES = [
    {'name': 'First Reporter', 'check': 'report_count', 'threshold': 1},
    {'name': 'Active Reporter', 'check': 'report_count', 'threshold': 5},
    {'name': 'Problem Solver', 'check': 'report_count', 'threshold': 10},
    {'name': 'Community Champion', 'check': 'report_count', 'threshold': 50},
]


def check_and_award_badges(user_id):
    """Check milestone badges and award any the user has earned.

    Returns a list of newly awarded badge dicts (empty if none).
    """
    user = db.session.get(User, user_id)
    if not user:
        return []

    awarded = []
    report_count = Report.query.filter_by(user_id=user_id).count()

    for milestone in BADGE_MILESTONES:
        badge = Badge.query.filter_by(name_en=milestone['name']).first()
        if not badge:
            continue

        existing = UserBadge.query.filter_by(
            user_id=user_id, badge_id=badge.id
        ).first()
        if existing:
            continue

        met = False
        if milestone['check'] == 'report_count':
            met = report_count >= milestone['threshold']

        if met:
            db.session.add(UserBadge(user_id=user_id, badge_id=badge.id))
            awarded.append(badge.to_dict())
            log_audit(
                'badge_award',
                user_id=user_id,
                target_type='badge',
                target_id=badge.id,
                details={'badge': badge.name_en},
            )

    if awarded:
        db.session.flush()

    return awarded
