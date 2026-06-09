from app import db
from app.models import User

from conftest import auth_header, register_user


def test_leaderboard_empty(client):
    response = client.get('/api/leaderboard')
    assert response.status_code == 200
    assert 'leaderboard' in response.get_json()


def test_gamification_stats_requires_auth(client):
    assert client.get('/api/gamification/stats').status_code == 401


def test_gamification_stats(client):
    citizen = register_user(client)
    response = client.get('/api/gamification/stats', headers=auth_header(citizen['token']))
    assert response.status_code == 200
    data = response.get_json()
    assert 'points' in data
    assert 'badges' in data


def test_reward_redeem_insufficient_points(client):
    citizen = register_user(client)
    response = client.post('/api/rewards/1/redeem', headers=auth_header(citizen['token']))
    assert response.status_code == 400


def test_reward_redeem_success(client, app):
    citizen = register_user(client)
    with app.app_context():
        user = User.query.filter_by(phone='+91-9876543211').first()
        user.points = 200
        db.session.commit()
    response = client.post('/api/rewards/1/redeem', headers=auth_header(citizen['token']))
    assert response.status_code == 200
    assert response.get_json()['points_remaining'] == 100


def test_badges_list(client):
    response = client.get('/api/badges')
    assert response.status_code == 200
    assert len(response.get_json()['badges']) >= 2
