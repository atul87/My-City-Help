from conftest import admin_token, auth_header, register_user


def test_status_change_creates_audit_log(client, app):
    citizen = register_user(client, phone='+91-9876543277')
    report = client.post('/api/reports', json={
        'category': 1,
        'title': 'Audit trail report',
        'description': 'Testing audit on resolve',
        'priority': 'High',
        'address': 'Kanpur',
        'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543277',
    }, headers=auth_header(citizen['token'])).get_json()['report']

    token = admin_token(client)
    client.put(
        f"/api/reports/{report['id']}/status",
        json={'status': 'In-Progress', 'notes': 'Assigned'},
        headers=auth_header(token),
    )

    logs = client.get('/api/admin/audit-logs', headers=auth_header(token)).get_json()['logs']
    assert any(
        log['action'] == 'status_change' and log['target_id'] == report['id']
        for log in logs
    )


def test_reward_redeem_creates_audit_log(client, app):
    from app import db
    from app.models import User

    citizen = register_user(client, phone='+91-9876543276')
    with app.app_context():
        user = User.query.filter_by(phone='+91-9876543276').first()
        user.points = 150
        db.session.commit()

    client.post('/api/rewards/1/redeem', headers=auth_header(citizen['token']))
    token = admin_token(client)
    logs = client.get('/api/admin/audit-logs', headers=auth_header(token)).get_json()['logs']
    assert any(log['action'] == 'reward_redeem' for log in logs)


def test_badge_award_creates_audit_log(client, app):
    citizen = register_user(client, phone='+91-9876543275')
    client.post('/api/reports', json={
        'category': 1,
        'title': 'Badge audit report',
        'description': 'First report badge',
        'priority': 'Low',
        'address': 'Kanpur',
        'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543275',
    }, headers=auth_header(citizen['token']))

    token = admin_token(client)
    logs = client.get('/api/admin/audit-logs', headers=auth_header(token)).get_json()['logs']
    assert any(log['action'] == 'badge_award' for log in logs)
