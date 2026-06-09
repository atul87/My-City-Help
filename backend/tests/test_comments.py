from conftest import auth_header, register_user


def _create_report(client, token):
    return client.post('/api/reports', json={
        'category': 1,
        'title': 'Comment suite report',
        'description': 'Report for comment tests',
        'priority': 'Low',
        'address': 'Kanpur',
        'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543211',
    }, headers=auth_header(token)).get_json()['report']


def test_comment_requires_auth(client):
    citizen = register_user(client, phone='+91-9876543299')
    report = _create_report(client, citizen['token'])
    response = client.post(f"/api/reports/{report['id']}/comments", json={'content': 'Hello'})
    assert response.status_code == 401


def test_comment_too_short(client):
    citizen = register_user(client, phone='+91-9876543298')
    report = _create_report(client, citizen['token'])
    response = client.post(
        f"/api/reports/{report['id']}/comments",
        json={'content': 'x'},
        headers=auth_header(citizen['token']),
    )
    assert response.status_code == 400


def test_comment_list_empty(client):
    citizen = register_user(client, phone='+91-9876543297')
    report = _create_report(client, citizen['token'])
    response = client.get(f"/api/reports/{report['id']}/comments")
    assert response.status_code == 200
    assert response.get_json()['comments'] == []


def test_comment_create_and_list(client):
    citizen = register_user(client, phone='+91-9876543296')
    report = _create_report(client, citizen['token'])
    url = f"/api/reports/{report['id']}/comments"
    created = client.post(url, json={'content': 'Needs attention'}, headers=auth_header(citizen['token']))
    assert created.status_code == 201
    comments = client.get(url).get_json()['comments']
    assert len(comments) == 1
    assert comments[0]['content'] == 'Needs attention'
