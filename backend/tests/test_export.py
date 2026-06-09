from conftest import admin_token, auth_header, register_user


def _seed_report(client, token):
    client.post('/api/reports', json={
        'category': 1,
        'title': 'Export test report',
        'description': 'For export validation',
        'priority': 'Medium',
        'address': 'Civil Lines, Kanpur',
        'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543211',
    }, headers=auth_header(token))


def test_export_csv_requires_admin(client):
    citizen = register_user(client, phone='+91-9876543288')
    response = client.get('/api/reports/export?format=csv', headers=auth_header(citizen['token']))
    assert response.status_code == 403


def test_export_csv_admin(client):
    citizen = register_user(client, phone='+91-9876543287')
    _seed_report(client, citizen['token'])
    token = admin_token(client)
    response = client.get('/api/reports/export?format=csv', headers=auth_header(token))
    assert response.status_code == 200
    assert 'text/csv' in response.content_type
    assert b'Tracking ID' in response.data
    assert b'Export test report' in response.data


def test_export_pdf_admin(client):
    citizen = register_user(client, phone='+91-9876543286')
    _seed_report(client, citizen['token'])
    token = admin_token(client)
    response = client.get('/api/reports/export?format=pdf', headers=auth_header(token))
    assert response.status_code == 200
    assert response.data.startswith(b'%PDF')


def test_export_invalid_format(client):
    token = admin_token(client)
    response = client.get('/api/reports/export?format=xlsx', headers=auth_header(token))
    assert response.status_code == 400
