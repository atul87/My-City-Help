from app import db
from datetime import datetime, timezone
import bcrypt

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), unique=True, nullable=False, index=True)
    email = db.Column(db.String(100), nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default='user')  # 'user' or 'admin'
    points = db.Column(db.Integer, default=0)
    level = db.Column(db.String(50), default='New Citizen')
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    
    # Relationships
    reports = db.relationship('Report', back_populates='user', lazy='dynamic')
    points_transactions = db.relationship('PointsTransaction', back_populates='user', lazy='dynamic')
    badges = db.relationship('UserBadge', back_populates='user', lazy='dynamic')
    redemptions = db.relationship('RewardRedemption', back_populates='user', lazy='dynamic')
    comments = db.relationship('Comment', back_populates='user', lazy='dynamic')
    upvotes = db.relationship('Upvote', back_populates='user', lazy='dynamic')
    
    def set_password(self, password):
        """Hash and set password"""
        self.password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    def check_password(self, password):
        """Verify password"""
        return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))
    
    def calculate_level(self):
        """Calculate user level based on points"""
        if self.points < 100:
            self.level = 'New Citizen'
        elif self.points < 300:
            self.level = 'Active Citizen'
        elif self.points < 600:
            self.level = 'Community Helper'
        elif self.points < 1000:
            self.level = 'Civic Leader'
        else:
            self.level = 'Super Citizen'
        return self.level
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'name': self.name,
            'phone': self.phone,
            'email': self.email,
            'role': self.role,
            'points': self.points,
            'level': self.level,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<User {self.name}>'
