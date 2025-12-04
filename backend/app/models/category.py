from app import db
from datetime import datetime

class Category(db.Model):
    __tablename__ = 'categories'
    
    id = db.Column(db.Integer, primary_key=True)
    name_en = db.Column(db.String(100), nullable=False)
    name_hi = db.Column(db.String(100), nullable=False)
    icon = db.Column(db.String(10), nullable=False)
    color = db.Column(db.String(7), nullable=False)
    department_en = db.Column(db.String(100), nullable=False)
    department_hi = db.Column(db.String(100), nullable=False)
    active = db.Column(db.Boolean, default=True)
    
    # Relationships
    reports = db.relationship('Report', back_populates='category', lazy='dynamic')
    
    def to_dict(self, lang='en'):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'name': {'en': self.name_en, 'hi': self.name_hi},
            'icon': self.icon,
            'color': self.color,
            'department': {'en': self.department_en, 'hi': self.department_hi}
        }
    
    def __repr__(self):
        return f'<Category {self.name_en}>'
