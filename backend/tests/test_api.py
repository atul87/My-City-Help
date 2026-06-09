from io import BytesIO

import pytest

from app import db
from app.models import User, UserBadge
from conftest import auth_header, register_user, admin_token


def test_health_and_frontend_are_served(client):
    health = client.get('/api/health')
    assert health.status_code == 200
    assert health.get_json()['database'] == 'ok'
    assert client.get('/').status_code == 200
    assert client.get('/sw.js').status_code == 200
    for path in (
        '/manifest.json',
        '/css/runtime-fixes.css',
        '/js/app.js',
        '/vendor/leaflet/leaflet.js',
        '/vendor/chart/chart.umd.min.js',
        '/assets/icon-192.png',
        '/404.html',
        '/500.html',
        '/offline.html',
    ):
        assert client.get(path).status_code == 200

    index = client.get('/').get_data(as_text=True)
    config = client.get('/js/config.js').get_data(as_text=True)
    assert 'unpkg.com/leaflet' not in index
    assert 'AIza' not in config


def test_registration_login_and_current_user(client):
    registered = register_user(client)
    assert registered['user']['id']
    login = client.post('/api/auth/login', json={
        'phone': '+91-9876543211',
        'password': 'demo123'
    })
    assert login.status_code == 200
    me = client.get('/api/auth/me', headers=auth_header(login.get_json()['token']))
    assert me.status_code == 200
    assert me.get_json()['user']['phone'] == '+91-9876543211'


def test_report_lifecycle_upvote_comment_and_points(client, app):
    citizen = register_user(client)
    token = citizen['token']
    created = client.post('/api/reports', json={
        'category': 1,
        'title': 'Large pothole',
        'description': 'Large pothole near the main crossing',
        'priority': 'High',
        'address': 'Mall Road, Kanpur',
        'latitude': 26.4499,
        'longitude': 80.3319,
        'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543211'
    }, headers=auth_header(token))
    assert created.status_code == 201
    report = created.get_json()['report']
    assert created.get_json()['points_earned'] == 10

    tracked = client.get(f"/api/reports/{report['tracking_id']}")
    assert tracked.status_code == 200
    assert tracked.get_json()['report']['history'][0]['status'] == 'Submitted'

    upvote_url = f"/api/reports/{report['id']}/upvote"
    assert client.post(upvote_url, headers=auth_header(token)).status_code == 200
    assert client.post(upvote_url, headers=auth_header(token)).status_code == 400

    comment_url = f"/api/reports/{report['id']}/comments"
    comment = client.post(comment_url, json={'content': 'This is still hazardous.'}, headers=auth_header(token))
    assert comment.status_code == 201
    assert len(client.get(comment_url).get_json()['comments']) == 1

    admin_tok = admin_token(client)
    status_url = f"/api/reports/{report['id']}/status"
    assert client.put(status_url, json={'status': 'Resolved'}, headers=auth_header(admin_tok)).status_code == 200

    with app.app_context():
        user = User.query.filter_by(phone='+91-9876543211').first()
        assert user.points == 35


def test_photo_upload_analytics_chat_and_reward(client):
    citizen = register_user(client, phone='+91-9876543212')
    token = citizen['token']
    created = client.post('/api/reports', data={
        'category': '1',
        'title': 'Broken road',
        'description': 'Road surface is broken near the school',
        'priority': 'Medium',
        'address': 'Civil Lines, Kanpur',
        'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543212',
        'photo': (BytesIO(b'fake-image-content'), 'road.jpg')
    }, headers=auth_header(token), content_type='multipart/form-data')
    assert created.status_code == 201
    assert created.get_json()['report']['photo_url'].endswith('.jpg')

    analytics = client.get('/api/analytics/summary').get_json()
    assert analytics['total_reports'] == 1
    assert len(analytics['monthly_trends']) == 6

    chat = client.post('/api/chat', json={'message': 'How do I track a report?'})
    assert chat.status_code == 200
    assert 'Track' in chat.get_json()['response']

    with client.application.app_context():
        user = User.query.filter_by(phone='+91-9876543212').first()
        user.points = 150
        db.session.commit()
    redeemed = client.post('/api/rewards/1/redeem', headers=auth_header(token))
    assert redeemed.status_code == 200
    assert redeemed.get_json()['points_remaining'] == 50


def test_user_profile_alias(client):
    registered = register_user(client, phone='+91-9876543213')
    profile = client.get('/api/user/profile', headers=auth_header(registered['token']))
    assert profile.status_code == 200
    assert profile.get_json()['user']['phone'] == '+91-9876543213'


def test_admin_stats_requires_auth(client):
    assert client.get('/api/admin/stats').status_code == 401


def test_admin_stats_with_token(client):
    token = admin_token(client)
    stats = client.get('/api/admin/stats', headers=auth_header(token))
    assert stats.status_code == 200
    data = stats.get_json()
    assert 'total_reports' in data
    assert 'Submitted' in data['by_status']


def test_badge_awarded_on_first_report(client, app):
    citizen = register_user(client, phone='+91-9876543214')
    token = citizen['token']
    client.post('/api/reports', json={
        'category': 1, 'title': 'Test pothole', 'description': 'A test pothole report',
        'priority': 'Low', 'address': 'Kanpur', 'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543214'
    }, headers=auth_header(token))
    with app.app_context():
        user = User.query.filter_by(phone='+91-9876543214').first()
        earned = UserBadge.query.filter_by(user_id=user.id).count()
        assert earned >= 1


@pytest.mark.parametrize('filename,phone', [
    ('photo.jpg', '+91-9876543201'),
    ('photo.png', '+91-9876543202'),
    ('photo.webp', '+91-9876543203'),
])
def test_photo_upload_formats(client, filename, phone):
    citizen = register_user(client, phone=phone)
    token = citizen['token']
    created = client.post('/api/reports', data={
        'category': '1',
        'title': f'Photo test {filename}',
        'description': 'Testing photo upload format',
        'priority': 'Low',
        'address': 'Kanpur',
        'reporter_name': 'Test Citizen',
        'reporter_phone': phone,
        'photo': (BytesIO(b'fake-image-bytes'), filename)
    }, headers=auth_header(token), content_type='multipart/form-data')
    assert created.status_code == 201
    assert created.get_json()['report']['photo_url'].endswith(filename.rsplit('.', 1)[-1])


def test_gamification_endpoints(client):
    assert client.get('/api/rewards').status_code == 200
    assert client.get('/api/badges').status_code == 200
    assert client.get('/api/leaderboard').status_code == 200


def test_comment_returns_user_name(client):
    citizen = register_user(client, phone='+91-9876543215')
    token = citizen['token']
    created = client.post('/api/reports', json={
        'category': 1, 'title': 'Comment test', 'description': 'Needs comment',
        'priority': 'Low', 'address': 'Kanpur', 'reporter_name': 'Test Citizen',
        'reporter_phone': '+91-9876543215'
    }, headers=auth_header(token))
    report_id = created.get_json()['report']['id']
    client.post(f'/api/reports/{report_id}/comments',
                json={'content': 'Visible comment'}, headers=auth_header(token))
    comments = client.get(f'/api/reports/{report_id}/comments').get_json()['comments']
    assert comments[0]['user']['name'] == 'Test Citizen'
