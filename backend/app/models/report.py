from app import db
from datetime import datetime, timezone

class Report(db.Model):
    __tablename__ = 'reports'
    
    id = db.Column(db.Integer, primary_key=True)
    tracking_id = db.Column(db.String(50), unique=True, nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey('categories.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    priority = db.Column(db.String(20), nullable=False)  # Low, Medium, High, Critical
    status = db.Column(db.String(20), default='Submitted')  # Submitted, In-Progress, Resolved, Rejected
    
    # Location
    address = db.Column(db.String(255), nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    
    # Media
    photo_url = db.Column(db.String(255), nullable=True)
    
    # Reporter info (for anonymous reports)
    reporter_name = db.Column(db.String(100), nullable=False)
    reporter_phone = db.Column(db.String(20), nullable=False)
    reporter_email = db.Column(db.String(100), nullable=True)
    
    # Engagement
    upvotes = db.Column(db.Integer, default=0)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    resolved_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    category = db.relationship('Category', back_populates='reports')
    user = db.relationship('User', back_populates='reports')
    history = db.relationship('ReportHistory', back_populates='report', lazy='dynamic', order_by='ReportHistory.changed_at.desc()')
    comments = db.relationship('Comment', back_populates='report', lazy='dynamic')
    upvote_records = db.relationship('Upvote', back_populates='report', lazy='dynamic')
    
    def to_dict(self, include_history=False):
        """Serialize to dictionary"""
        data = {
            'id': self.id,
            'tracking_id': self.tracking_id,
            'category_id': self.category_id,
            'category': self.category.to_dict() if self.category else None,
            'title': self.title,
            'description': self.description,
            'priority': self.priority,
            'status': self.status,
            'address': self.address,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'photo_url': self.photo_url,
            'reporter_name': self.reporter_name,
            'reporter_phone': self.reporter_phone,
            'reporter_email': self.reporter_email,
            'upvotes': self.upvotes,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'resolved_at': self.resolved_at.isoformat() if self.resolved_at else None,
            'location': {
                'lat': self.latitude,
                'lng': self.longitude
            } if self.latitude is not None and self.longitude is not None else None
        }
        
        if include_history:
            data['history'] = [h.to_dict() for h in self.history.all()]
        
        return data
    
    def __repr__(self):
        return f'<Report {self.tracking_id}>'


class ReportHistory(db.Model):
    __tablename__ = 'report_history'
    
    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(db.Integer, db.ForeignKey('reports.id'), nullable=False)
    status = db.Column(db.String(50), nullable=False)
    notes = db.Column(db.Text, nullable=True)
    changed_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    changed_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    report = db.relationship('Report', back_populates='history')
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'status': self.status,
            'notes': self.notes,
            'changed_at': self.changed_at.isoformat() if self.changed_at else None
        }
    
    def __repr__(self):
        return f'<ReportHistory {self.report_id} -> {self.status}>'
