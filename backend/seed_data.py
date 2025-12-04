"""
Database seeding script
Run this to populate initial data
"""
from app import create_app, db
from app.models import Category, Badge, Reward, User
from datetime import datetime

def seed_database():
    app = create_app()
    
    with app.app_context():
        print("🌱 Seeding database...")
        
        # Clear existing data (optional)
        # db.drop_all()
        # db.create_all()
        
        # Seed Categories
        if Category.query.count() == 0:
            categories = [
                Category(
                    name_en='Pothole', name_hi='गड्ढा',
                    icon='🕳️', color='#FF5722',
                    department_en='Public Works', department_hi='लोक निर्माण'
                ),
                Category(
                    name_en='Street Light', name_hi='स्ट्रीट लाइट',
                    icon='💡', color='#FFC107',
                    department_en='Electrical', department_hi='विद्युत'
                ),
                Category(
                    name_en='Garbage', name_hi='कचरा',
                    icon='🗑️', color='#4CAF50',
                    department_en='Sanitation', department_hi='स्वच्छता'
                ),
                Category(
                    name_en='Water Leakage', name_hi='पानी का रिसाव',
                    icon='💧', color='#2196F3',
                    department_en='Water Board', department_hi='जल बोर्ड'
                ),
                Category(
                    name_en='Illegal Dumping', name_hi='अवैध कचरा',
                    icon='🚮', color='#795548',
                    department_en='Environment', department_hi='पर्यावरण'
                ),
                Category(
                    name_en='Tree/Green', name_hi='पेड़/हरियाली',
                    icon='🌳', color='#8BC34A',
                    department_en='Horticulture', department_hi='बागवानी'
                )
            ]
            db.session.add_all(categories)
            print(f"✅ Seeded {len(categories)} categories")
        
        # Seed Badges
        if Badge.query.count() == 0:
            badges = [
                Badge(
                    name_en='First Reporter', name_hi='पहला रिपोर्टर',
                    description_en='Submitted first report', description_hi='पहली रिपोर्ट जमा की',
                    icon='🌟', points_required=10
                ),
                Badge(
                    name_en='Voice Pioneer', name_hi='वॉइस अग्रदूत',
                    description_en='Used voice input', description_hi='वॉइस इनपुट का उपयोग किया',
                    icon='🎤', points_required=50
                ),
                Badge(
                    name_en='AI Collaborator', name_hi='एआई सहयोगी',
                    description_en='Used AI assistance', description_hi='एआई सहायता का उपयोग किया',
                    icon='🤖', points_required=100
                ),
                Badge(
                    name_en='Problem Solver', name_hi='समस्या समाधानकर्ता',
                    description_en='10 reports resolved', description_hi='10 रिपोर्ट हल की',
                    icon='✅', points_required=200
                ),
                Badge(
                    name_en='Community Champion', name_hi='समुदाय चैंपियन',
                    description_en='50 reports resolved', description_hi='50 रिपोर्ट हल की',
                    icon='🏆', points_required=500
                )
            ]
            db.session.add_all(badges)
            print(f"✅ Seeded {len(badges)} badges")
        
        # Seed Rewards
        if Reward.query.count() == 0:
            rewards = [
                Reward(
                    title_en='Digital Certificate', title_hi='डिजिटल प्रमाणपत्र',
                    description_en='Official certificate of appreciation', description_hi='आधिकारिक प्रशंसा पत्र',
                    icon='📜', points_cost=100, reward_type='certificate'
                ),
                Reward(
                    title_en='Civic Hero T-Shirt', title_hi='सिविक हीरो टी-शर्ट',
                    description_en='Premium branded t-shirt', description_hi='प्रीमियम ब्रांडेड टी-शर्ट',
                    icon='👕', points_cost=300, reward_type='merchandise'
                ),
                Reward(
                    title_en='Tree Plantation', title_hi='वृक्षारोपण',
                    description_en='A tree planted in your name', description_hi='आपके नाम पर एक पेड़',
                    icon='🌳', points_cost=200, reward_type='environmental'
                ),
                Reward(
                    title_en='Property Tax Discount', title_hi='संपत्ति कर छूट',
                    description_en='5% discount voucher', description_hi='5% छूट वाउचर',
                    icon='💰', points_cost=500, reward_type='voucher'
                )
            ]
            db.session.add_all(rewards)
            print(f"✅ Seeded {len(rewards)} rewards")
        
        # Create demo users
        if User.query.count() == 0:
            # Regular user
            demo_user = User(
                name='Demo User',
                phone='+91-9876543210',
                email='demo@example.com',
                role='user',
                points=150,
                level='Active Citizen'
            )
            demo_user.set_password('demo123')
            db.session.add(demo_user)
            
            # Admin user
            admin_user = User(
                name='Admin User',
                phone='admin',
                email='admin@kanpur.gov.in',
                role='admin',
                points=0,
                level='Admin'
            )
            admin_user.set_password('admin123')
            db.session.add(admin_user)
            
            print("✅ Seeded 2 demo users")
            print("   👤 User: +91-9876543210 / demo123")
            print("   👤 Admin: admin / admin123")
        
        db.session.commit()
        print("\n🎉 Database seeding completed!")

if __name__ == '__main__':
    seed_database()
