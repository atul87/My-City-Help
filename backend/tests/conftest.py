import os
import sys

import pytest


sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app import create_app, db
from app.models import Badge, Category, Reward, User


@pytest.fixture()
def app(tmp_path):
    app = create_app('testing')
    app.config.update(UPLOAD_FOLDER=str(tmp_path / 'uploads'))
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    with app.app_context():
        db.create_all()
        categories = [
            Category(
                name_en='Pothole', name_hi='Pothole', icon='P', color='#FF5722',
                department_en='Public Works', department_hi='Public Works'
            ),
            Category(
                name_en='Garbage', name_hi='Garbage', icon='G', color='#4CAF50',
                department_en='Sanitation', department_hi='Sanitation'
            ),
        ]
        reward = Reward(
            title_en='Certificate', title_hi='Certificate',
            description_en='Certificate', description_hi='Certificate',
            points_cost=100, icon='C', reward_type='certificate'
        )
        admin = User(name='Admin User', phone='admin', role='admin', points=0, level='Admin')
        admin.set_password('admin123')
        badges = [
            Badge(name_en='First Reporter', name_hi='First Reporter',
                  description_en='First report', description_hi='First report',
                  icon='1', points_required=10),
            Badge(name_en='Active Reporter', name_hi='Active Reporter',
                  description_en='5 reports', description_hi='5 reports',
                  icon='5', points_required=50),
        ]
        db.session.add_all([*categories, reward, admin, *badges])
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def auth_header(token):
    return {'Authorization': f'Bearer {token}'}


def register_user(client, phone='+91-9876543211'):
    response = client.post('/api/auth/register', json={
        'name': 'Test Citizen',
        'phone': phone,
        'email': 'citizen@example.com',
        'password': 'demo123'
    })
    assert response.status_code == 201
    return response.get_json()


def admin_token(client):
    login = client.post('/api/admin/login', json={'username': 'admin', 'password': 'admin123'})
    assert login.status_code == 200
    return login.get_json()['token']
