# Smart Portable Cabin — Main Flask Application
import re
from datetime import datetime, timezone, timedelta

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from config import Config
from models import db, User, Booking, Query
from auth import (
    hash_password, check_password, generate_token,
    login_required, admin_required,
)
from email_service import (
    mail,
    send_query_notification_to_admin,
    send_query_confirmation_to_customer,
    send_booking_confirmation,
    send_booking_status_update,
)
from utils import generate_reference_id


def create_app():
    """Flask application factory."""
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialize extensions
    db.init_app(app)
    mail.init_app(app)
    CORS(app, resources={r"/api/*": {
        "origins": Config.CORS_ORIGINS,
        "supports_credentials": True,
        "allow_headers": [
            "Content-Type",
            "Authorization",
            "ngrok-skip-browser-warning",
        ],
    }})

    limiter = Limiter(
        key_func=get_remote_address,
        app=app,
        default_limits=[Config.RATELIMIT_DEFAULT],
        storage_uri=Config.RATELIMIT_STORAGE_URI,
    )

    # Create tables on startup
    with app.app_context():
        db.create_all()

    # ──────────────────────────────────────
    # AUTH ROUTES
    # ──────────────────────────────────────

    @app.route('/api/auth/signup', methods=['POST'])
    @limiter.limit("10 per minute")
    def signup():
        data = request.get_json() or {}
        name = (data.get('name') or '').strip()
        email = (data.get('email') or '').strip().lower()
        phone = (data.get('phone') or '').strip()
        password = data.get('password') or ''

        # Validation
        errors = []
        if not name:
            errors.append('Name is required')
        if not email or not re.match(r'^[^@]+@[^@]+\.[^@]+$', email):
            errors.append('Valid email is required')
        if not phone or not re.match(r'^\+?\d{10,15}$', phone):
            errors.append('Valid phone number is required (10-15 digits)')
        if len(password) < 6:
            errors.append('Password must be at least 6 characters')
        if errors:
            return jsonify({'errors': errors}), 400

        # Check duplicates
        if User.query.filter_by(email=email).first():
            return jsonify({'errors': ['Email already registered']}), 409
        if User.query.filter_by(phone=phone).first():
            return jsonify({'errors': ['Phone number already registered']}), 409

        user = User(
            name=name,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
        )
        db.session.add(user)
        db.session.commit()

        token = generate_token(user)
        return jsonify({
            'message': 'Account created successfully',
            'token': token,
            'user': user.to_dict(),
        }), 201

    @app.route('/api/auth/login', methods=['POST'])
    @limiter.limit("15 per minute")
    def login():
        data = request.get_json() or {}
        identifier = (data.get('email') or data.get('phone') or '').strip().lower()
        password = data.get('password') or ''

        if not identifier or not password:
            return jsonify({'errors': ['Email/phone and password are required']}), 400

        # Find user by email or phone
        user = User.query.filter(
            (User.email == identifier) | (User.phone == identifier)
        ).first()

        if not user or not check_password(password, user.password_hash):
            return jsonify({'errors': ['Invalid credentials']}), 401

        token = generate_token(user)
        return jsonify({
            'message': 'Login successful',
            'token': token,
            'user': user.to_dict(),
        })

    # ──────────────────────────────────────
    # PUBLIC QUERY ROUTE
    # ──────────────────────────────────────

    @app.route('/api/queries', methods=['POST'])
    @limiter.limit("5 per minute")
    def submit_query():
        data = request.get_json() or {}
        name = (data.get('name') or '').strip()
        phone = (data.get('phone') or '').strip()
        email = (data.get('email') or '').strip().lower()
        city = (data.get('city') or '').strip()
        cabin_type = (data.get('cabin_type') or '').strip()
        message = (data.get('message') or '').strip()

        # Validation
        errors = []
        if not name:
            errors.append('Name is required')
        if not phone:
            errors.append('Phone is required')
        if not email or not re.match(r'^[^@]+@[^@]+\.[^@]+$', email):
            errors.append('Valid email is required')
        if errors:
            return jsonify({'errors': errors}), 400

        # Duplicate submission guard (same email+phone+cabin_type within 10 minutes)
        ten_mins_ago = datetime.now(timezone.utc) - timedelta(minutes=10)
        duplicate = Query.query.filter(
            Query.email == email,
            Query.phone == phone,
            Query.cabin_type == cabin_type,
            Query.created_at >= ten_mins_ago,
        ).first()
        if duplicate:
            return jsonify({
                'message': 'We already received your enquiry. We will get back to you soon!',
                'duplicate': True,
            }), 200

        query = Query(
            name=name,
            phone=phone,
            email=email,
            city=city,
            cabin_type=cabin_type,
            message=message,
        )
        db.session.add(query)
        db.session.commit()

        # Send notification emails (non-blocking — failures are logged, not raised)
        query_dict = query.to_dict()
        send_query_notification_to_admin(query_dict)
        send_query_confirmation_to_customer(query_dict)

        return jsonify({
            'message': 'Your enquiry has been submitted successfully! We will contact you soon.',
            'query': query_dict,
        }), 201

    # ──────────────────────────────────────
    # USER ROUTES (authenticated)
    # ──────────────────────────────────────

    @app.route('/api/user/profile', methods=['GET'])
    @login_required
    def get_profile(user):
        return jsonify({'user': user.to_dict()})

    @app.route('/api/user/bookings', methods=['GET'])
    @login_required
    def get_user_bookings(user):
        bookings = Booking.query.filter_by(user_id=user.id).order_by(
            Booking.created_at.desc()
        ).all()
        return jsonify({'bookings': [b.to_dict() for b in bookings]})

    @app.route('/api/user/bookings', methods=['POST'])
    @login_required
    @limiter.limit("10 per hour")
    def create_booking(user):
        data = request.get_json() or {}
        cabin_type = (data.get('cabin_type') or '').strip()
        date_str = (data.get('date') or '').strip()
        time_str = (data.get('time') or '').strip()
        purpose = (data.get('purpose') or '').strip()

        # Validation
        errors = []
        if not cabin_type:
            errors.append('Cabin type is required')
        if not date_str:
            errors.append('Date is required')
        if not time_str:
            errors.append('Time is required')
        if errors:
            return jsonify({'errors': errors}), 400

        # Parse date and time
        try:
            booking_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'errors': ['Invalid date format (expected YYYY-MM-DD)']}), 400
        try:
            booking_time = datetime.strptime(time_str, '%H:%M').time()
        except ValueError:
            return jsonify({'errors': ['Invalid time format (expected HH:MM)']}), 400

        # Check if date is not in the past
        if booking_date < datetime.now().date():
            return jsonify({'errors': ['Cannot book a date in the past']}), 400

        # Slot conflict check (soft — warns but doesn't block)
        conflict = Booking.query.filter(
            Booking.date == booking_date,
            Booking.time == booking_time,
            Booking.status.in_(['Pending', 'Confirmed']),
        ).first()
        slot_warning = None
        if conflict:
            slot_warning = (
                f"Note: Another booking exists for {date_str} at {time_str}. "
                f"Your request is still submitted — we'll coordinate timing."
            )

        # Duplicate submission guard (same user, same date/time within 10 minutes)
        ten_mins_ago = datetime.now(timezone.utc) - timedelta(minutes=10)
        duplicate = Booking.query.filter(
            Booking.user_id == user.id,
            Booking.date == booking_date,
            Booking.time == booking_time,
            Booking.created_at >= ten_mins_ago,
        ).first()
        if duplicate:
            return jsonify({
                'message': 'You already have a booking request for this slot.',
                'booking': duplicate.to_dict(),
                'duplicate': True,
            }), 200

        reference_id = generate_reference_id()
        booking = Booking(
            reference_id=reference_id,
            user_id=user.id,
            cabin_type=cabin_type,
            date=booking_date,
            time=booking_time,
            purpose=purpose,
        )
        db.session.add(booking)
        db.session.commit()

        booking_dict = booking.to_dict()

        # Send confirmation emails
        send_booking_confirmation(booking_dict, user.email, user.name)

        response = {
            'message': 'Booking created successfully!',
            'booking': booking_dict,
        }
        if slot_warning:
            response['warning'] = slot_warning

        return jsonify(response), 201

    # ──────────────────────────────────────
    # ADMIN ROUTES
    # ──────────────────────────────────────

    @app.route('/api/admin/bookings', methods=['GET'])
    @admin_required
    def admin_get_bookings(user):
        query = Booking.query

        # Filters
        status = request.args.get('status')
        if status:
            query = query.filter(Booking.status == status)

        date_from = request.args.get('date_from')
        if date_from:
            try:
                query = query.filter(Booking.date >= datetime.strptime(date_from, '%Y-%m-%d').date())
            except ValueError:
                pass

        date_to = request.args.get('date_to')
        if date_to:
            try:
                query = query.filter(Booking.date <= datetime.strptime(date_to, '%Y-%m-%d').date())
            except ValueError:
                pass

        search = request.args.get('search', '').strip()
        if search:
            query = query.join(User).filter(
                (User.name.ilike(f'%{search}%')) |
                (User.email.ilike(f'%{search}%')) |
                (User.phone.ilike(f'%{search}%')) |
                (Booking.reference_id.ilike(f'%{search}%'))
            )

        bookings = query.order_by(Booking.created_at.desc()).all()
        return jsonify({'bookings': [b.to_dict() for b in bookings]})

    @app.route('/api/admin/bookings/<int:booking_id>', methods=['PATCH'])
    @admin_required
    def admin_update_booking(user, booking_id):
        booking = Booking.query.get(booking_id)
        if not booking:
            return jsonify({'error': 'Booking not found'}), 404

        data = request.get_json() or {}
        new_status = data.get('status')
        valid_statuses = ['Pending', 'Confirmed', 'Completed', 'Cancelled']
        if new_status not in valid_statuses:
            return jsonify({'error': f'Invalid status. Must be one of: {valid_statuses}'}), 400

        old_status = booking.status
        booking.status = new_status
        booking.status_updated_at = datetime.now(timezone.utc)
        db.session.commit()

        # Notify customer of status change
        if old_status != new_status:
            send_booking_status_update(
                booking.to_dict(),
                booking.user.email,
                booking.user.name,
            )

        return jsonify({
            'message': f'Booking status updated to {new_status}',
            'booking': booking.to_dict(),
        })

    @app.route('/api/admin/queries', methods=['GET'])
    @admin_required
    def admin_get_queries(user):
        query = Query.query

        # Filters
        status = request.args.get('status')
        if status:
            query = query.filter(Query.status == status)

        date_from = request.args.get('date_from')
        if date_from:
            try:
                from_date = datetime.strptime(date_from, '%Y-%m-%d').replace(tzinfo=timezone.utc)
                query = query.filter(Query.created_at >= from_date)
            except ValueError:
                pass

        date_to = request.args.get('date_to')
        if date_to:
            try:
                to_date = datetime.strptime(date_to, '%Y-%m-%d').replace(
                    hour=23, minute=59, second=59, tzinfo=timezone.utc
                )
                query = query.filter(Query.created_at <= to_date)
            except ValueError:
                pass

        search = request.args.get('search', '').strip()
        if search:
            query = query.filter(
                (Query.name.ilike(f'%{search}%')) |
                (Query.email.ilike(f'%{search}%')) |
                (Query.phone.ilike(f'%{search}%'))
            )

        queries = query.order_by(Query.created_at.desc()).all()
        return jsonify({'queries': [q.to_dict() for q in queries]})

    @app.route('/api/admin/queries/<int:query_id>', methods=['PATCH'])
    @admin_required
    def admin_update_query(user, query_id):
        query_obj = Query.query.get(query_id)
        if not query_obj:
            return jsonify({'error': 'Query not found'}), 404

        data = request.get_json() or {}
        new_status = data.get('status')
        valid_statuses = ['New', 'Contacted', 'Closed']
        if new_status not in valid_statuses:
            return jsonify({'error': f'Invalid status. Must be one of: {valid_statuses}'}), 400

        query_obj.status = new_status
        db.session.commit()

        return jsonify({
            'message': f'Query status updated to {new_status}',
            'query': query_obj.to_dict(),
        })

    # ──────────────────────────────────────
    # HEALTH CHECK
    # ──────────────────────────────────────

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({'status': 'ok', 'message': 'Smart Portable Cabin API is running'})

    return app


if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
