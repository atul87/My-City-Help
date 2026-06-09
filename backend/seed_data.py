"""Create the local database and idempotently seed required application data."""

from app import create_app, db
from app.models import Badge, Category, Reward, User


CATEGORIES = [
    ('Pothole', 'P', '#FF5722', 'Public Works'),
    ('Street Light', 'L', '#FFC107', 'Electrical'),
    ('Garbage', 'G', '#4CAF50', 'Sanitation'),
    ('Water Leakage', 'W', '#2196F3', 'Water Board'),
    ('Illegal Dumping', 'D', '#795548', 'Environment'),
    ('Tree/Green', 'T', '#8BC34A', 'Horticulture'),
]

BADGES = [
    ('First Reporter', 'Submitted first report', '1', 10),
    ('Active Reporter', 'Submitted 5 reports', '5', 50),
    ('Voice Pioneer', 'Used voice input', 'V', 50),
    ('AI Collaborator', 'Used AI assistance', 'A', 100),
    ('Problem Solver', 'Helped resolve reports', 'S', 200),
    ('Community Champion', 'Outstanding civic contribution', 'C', 500),
]

REWARDS = [
    ('Digital Certificate', 'Official certificate of appreciation', 'C', 100, 'certificate'),
    ('Tree Plantation', 'A tree planted in your name', 'T', 200, 'environmental'),
    ('Civic Hero T-Shirt', 'Civic program merchandise', 'M', 300, 'merchandise'),
    ('Property Tax Discount', 'Discount voucher subject to approval', 'D', 500, 'voucher'),
]


def seed_database():
    app = create_app()
    with app.app_context():
        db.create_all()

        for name, icon, color, department in CATEGORIES:
            if not Category.query.filter_by(name_en=name).first():
                db.session.add(Category(
                    name_en=name, name_hi=name, icon=icon, color=color,
                    department_en=department, department_hi=department
                ))

        for name, description, icon, points in BADGES:
            if not Badge.query.filter_by(name_en=name).first():
                db.session.add(Badge(
                    name_en=name, name_hi=name,
                    description_en=description, description_hi=description,
                    icon=icon, points_required=points
                ))

        for title, description, icon, points, reward_type in REWARDS:
            if not Reward.query.filter_by(title_en=title).first():
                db.session.add(Reward(
                    title_en=title, title_hi=title,
                    description_en=description, description_hi=description,
                    icon=icon, points_cost=points, reward_type=reward_type
                ))

        if not User.query.filter_by(phone='+91-9876543210').first():
            user = User(
                name='Demo User', phone='+91-9876543210', email='demo@example.com',
                role='user', points=150, level='Active Citizen'
            )
            user.set_password('demo123')
            db.session.add(user)

        if not User.query.filter_by(phone='admin').first():
            admin = User(
                name='Admin User', phone='admin', email='admin@kanpur.gov.in',
                role='admin', points=0, level='Admin'
            )
            admin.set_password('admin123')
            db.session.add(admin)

        db.session.commit()
        print('Database ready.')
        print('Demo user: +91-9876543210 / demo123')
        print('Admin user: admin / admin123')


if __name__ == '__main__':
    seed_database()
