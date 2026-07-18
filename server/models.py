# Smart Portable Cabin — Database Models
from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class User(db.Model):
    """User accounts for customers and the admin."""
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(15), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    bookings = db.relationship('Booking', backref='user', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'is_admin': self.is_admin,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class Booking(db.Model):
    """Booking / appointment requests from authenticated users.

    Supports single-day and multi-day (date-range) bookings.
    - Single-day: start_date == end_date
    - Multi-day:  start_date < end_date
    Conflict checks use the [start_date, end_date] range.
    """
    __tablename__ = 'bookings'

    id = db.Column(db.Integer, primary_key=True)
    reference_id = db.Column(db.String(20), unique=True, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    cabin_type = db.Column(db.String(50), nullable=False)

    # Date range — for single-day bookings, end_date == start_date
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)

    # Time preference (optional — kept for backward compat)
    time = db.Column(db.Time, nullable=True)

    purpose = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), default='Pending')  # Pending → Confirmed → Completed / Cancelled
    payment_status = db.Column(db.String(20), default='Pending')  # Pending / Paid

    status_updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'reference_id': self.reference_id,
            'user_id': self.user_id,
            'user_name': self.user.name if self.user else None,
            'user_email': self.user.email if self.user else None,
            'user_phone': self.user.phone if self.user else None,
            'cabin_type': self.cabin_type,
            'start_date': self.start_date.isoformat() if self.start_date else None,
            'end_date': self.end_date.isoformat() if self.end_date else None,
            # Backward-compat alias
            'date': self.start_date.isoformat() if self.start_date else None,
            'time': self.time.strftime('%H:%M') if self.time else None,
            'purpose': self.purpose,
            'status': self.status,
            'payment_status': self.payment_status,
            'status_updated_at': self.status_updated_at.isoformat() if self.status_updated_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class Query(db.Model):
    """Public query/contact form submissions (no login required)."""
    __tablename__ = 'queries'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(15), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    city = db.Column(db.String(100), nullable=True)
    cabin_type = db.Column(db.String(50), nullable=True)
    message = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), default='New')  # New → Contacted → Closed
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'phone': self.phone,
            'email': self.email,
            'city': self.city,
            'cabin_type': self.cabin_type,
            'message': self.message,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
