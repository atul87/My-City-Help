from app import db
from datetime import datetime, timezone

class Badge(db.Model):
    __tablename__ = 'badges'
    
    id = db.Column(db.Integer, primary_key=True)
    name_en = db.Column(db.String(100), nullable=False)
    name_hi = db.Column(db.String(100), nullable=False)
    description_en = db.Column(db.String(255), nullable=False)
    description_hi = db.Column(db.String(255), nullable=False)
    icon = db.Column(db.String(10), nullable=False)
    points_required = db.Column(db.Integer, nullable=False)
    
    # Relationships
    user_badges = db.relationship('UserBadge', back_populates='badge', lazy='dynamic')
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'name': {'en': self.name_en, 'hi': self.name_hi},
            'description': {'en': self.description_en, 'hi': self.description_hi},
            'icon': self.icon,
            'points': self.points_required
        }
    
    def __repr__(self):
        return f'<Badge {self.name_en}>'


class UserBadge(db.Model):
    __tablename__ = 'user_badges'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    badge_id = db.Column(db.Integer, db.ForeignKey('badges.id'), nullable=False)
    earned_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    user = db.relationship('User', back_populates='badges')
    badge = db.relationship('Badge', back_populates='user_badges')
    
    __table_args__ = (db.UniqueConstraint('user_id', 'badge_id', name='unique_user_badge'),)
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'badge': self.badge.to_dict() if self.badge else None,
            'earned_at': self.earned_at.isoformat() if self.earned_at else None
        }
    
    def __repr__(self):
        return f'<UserBadge user={self.user_id} badge={self.badge_id}>'


class Reward(db.Model):
    __tablename__ = 'rewards'
    
    id = db.Column(db.Integer, primary_key=True)
    title_en = db.Column(db.String(100), nullable=False)
    title_hi = db.Column(db.String(100), nullable=False)
    description_en = db.Column(db.String(255), nullable=False)
    description_hi = db.Column(db.String(255), nullable=False)
    points_cost = db.Column(db.Integer, nullable=False)
    icon = db.Column(db.String(10), nullable=False)
    reward_type = db.Column(db.String(50), nullable=False)
    available = db.Column(db.Boolean, default=True)
    
    # Relationships
    redemptions = db.relationship('RewardRedemption', back_populates='reward', lazy='dynamic')
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'title': {'en': self.title_en, 'hi': self.title_hi},
            'description': {'en': self.description_en, 'hi': self.description_hi},
            'points': self.points_cost,
            'icon': self.icon,
            'type': self.reward_type,
            'available': self.available
        }
    
    def __repr__(self):
        return f'<Reward {self.title_en}>'


class RewardRedemption(db.Model):
    __tablename__ = 'reward_redemptions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    reward_id = db.Column(db.Integer, db.ForeignKey('rewards.id'), nullable=False)
    redeemed_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    status = db.Column(db.String(20), default='pending')  # pending, approved, delivered
    
    # Relationships
    user = db.relationship('User', back_populates='redemptions')
    reward = db.relationship('Reward', back_populates='redemptions')
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'reward': self.reward.to_dict() if self.reward else None,
            'redeemed_at': self.redeemed_at.isoformat() if self.redeemed_at else None,
            'status': self.status
        }
    
    def __repr__(self):
        return f'<RewardRedemption user={self.user_id} reward={self.reward_id}>'


class PointsTransaction(db.Model):
    __tablename__ = 'points_transactions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    points = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.String(200), nullable=False)
    report_id = db.Column(db.Integer, db.ForeignKey('reports.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    user = db.relationship('User', back_populates='points_transactions')
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'points': self.points,
            'reason': self.reason,
            'report_id': self.report_id,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<PointsTransaction user={self.user_id} points={self.points}>'
