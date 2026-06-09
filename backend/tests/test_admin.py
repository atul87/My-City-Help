from conftest import admin_token, auth_header, register_user


def test_admin_login_success(client):
    response = client.post('/api/admin/login', json={'username': 'admin', 'password': 'admin123'})
    assert response.status_code == 200
    assert response.get_json()['token']


def test_admin_login_invalid(client):
    response = client.post('/api/admin/login', json={'username': 'admin', 'password': 'wrong'})
    assert response.status_code == 401


def test_admin_reports_requires_auth(client):
    assert client.get('/api/admin/reports').status_code == 401


def test_admin_reports_list(client):
    token = admin_token(client)
    response = client.get('/api/admin/reports', headers=auth_header(token))
    assert response.status_code == 200
    assert 'reports' in response.get_json()


def test_admin_audit_logs(client, app):
    token = admin_token(client)
    response = client.get('/api/admin/audit-logs', headers=auth_header(token))
    assert response.status_code == 200
    logs = response.get_json()['logs']
    assert any(log['action'] == 'admin_login' for log in logs)


def test_citizen_cannot_view_audit_logs(client):
    citizen = register_user(client)
    response = client.get('/api/admin/audit-logs', headers=auth_header(citizen['token']))
    assert response.status_code == 403
