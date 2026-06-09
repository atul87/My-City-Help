from app import db
from datetime import datetime, timezone

class Comment(db.Model):
    __tablename__ = 'comments'
    
    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(db.Integer, db.ForeignKey('reports.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    report = db.relationship('Report', back_populates='comments')
    user = db.relationship('User', back_populates='comments')
    
    def to_dict(self):
        """Serialize to dictionary"""
        return {
            'id': self.id,
            'user': self.user.to_dict() if self.user else None,
            'content': self.content,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<Comment {self.id} on Report {self.report_id}>'


class Upvote(db.Model):
    __tablename__ = 'upvotes'
    
    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(db.Integer, db.ForeignKey('reports.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    # Relationships
    report = db.relationship('Report', back_populates='upvote_records')
    user = db.relationship('User', back_populates='upvotes')
    
    __table_args__ = (db.UniqueConstraint('report_id', 'user_id', name='unique_upvote'),)
    
    def __repr__(self):
        return f'<Upvote user={self.user_id} report={self.report_id}>'
