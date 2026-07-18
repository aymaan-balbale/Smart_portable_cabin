# Smart Portable Cabin — Main Flask Application
import re
import calendar
from datetime import datetime, timezone, timedelta, date

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from sqlalchemy import func, case, or_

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
    # AVAILABILITY (public — customers check open slots)
    # ──────────────────────────────────────

    @app.route('/api/availability', methods=['GET'])
    def get_availability():
        """Return per-day availability status for a cabin type in a given month.

        Query params:
            cabin_type (required): e.g., "Office Cabin"
            month (required): YYYY-MM format

        Response: { days: { "2026-07-01": "available", "2026-07-02": "booked", ... } }
        Statuses: "available", "booked" (Confirmed), "pending" (Pending)
        """
        cabin_type = request.args.get('cabin_type', '').strip()
        month_str = request.args.get('month', '').strip()

        if not cabin_type:
            return jsonify({'error': 'cabin_type is required'}), 400
        if not month_str or not re.match(r'^\d{4}-\d{2}$', month_str):
            return jsonify({'error': 'month must be in YYYY-MM format'}), 400

        try:
            year, month = int(month_str[:4]), int(month_str[5:7])
            _, last_day = calendar.monthrange(year, month)
        except (ValueError, IndexError):
            return jsonify({'error': 'Invalid month'}), 400

        month_start = date(year, month, 1)
        month_end = date(year, month, last_day)

        # Find all bookings that overlap this month for this cabin type
        overlapping = Booking.query.filter(
            Booking.cabin_type == cabin_type,
            Booking.status.in_(['Pending', 'Confirmed']),
            Booking.start_date <= month_end,
            Booking.end_date >= month_start,
        ).all()

        # Build day-by-day status map
        days = {}
        for day_num in range(1, last_day + 1):
            current_day = date(year, month, day_num)
            day_status = 'available'

            for booking in overlapping:
                if booking.start_date <= current_day <= booking.end_date:
                    if booking.status == 'Confirmed':
                        day_status = 'booked'
                        break  # Confirmed takes priority
                    elif booking.status == 'Pending':
                        day_status = 'pending'
                        # Don't break — a Confirmed booking on the same day should override

            days[current_day.isoformat()] = day_status

        return jsonify({'days': days, 'cabin_type': cabin_type, 'month': month_str})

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
        start_date_str = (data.get('start_date') or data.get('date') or '').strip()
        end_date_str = (data.get('end_date') or '').strip()
        time_str = (data.get('time') or '').strip()
        purpose = (data.get('purpose') or '').strip()

        # Validation
        errors = []
        if not cabin_type:
            errors.append('Cabin type is required')
        if not start_date_str:
            errors.append('Start date is required')
        if errors:
            return jsonify({'errors': errors}), 400

        # Parse dates
        try:
            booking_start = datetime.strptime(start_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'errors': ['Invalid start date format (expected YYYY-MM-DD)']}), 400

        if end_date_str:
            try:
                booking_end = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'errors': ['Invalid end date format (expected YYYY-MM-DD)']}), 400
        else:
            booking_end = booking_start  # Single-day booking

        if booking_end < booking_start:
            return jsonify({'errors': ['End date cannot be before start date']}), 400

        # Check if dates are not in the past
        if booking_start < datetime.now().date():
            return jsonify({'errors': ['Cannot book dates in the past']}), 400

        # Max booking duration guard (30 days)
        if (booking_end - booking_start).days > 30:
            return jsonify({'errors': ['Booking duration cannot exceed 30 days']}), 400

        # Parse time (optional)
        booking_time = None
        if time_str:
            try:
                booking_time = datetime.strptime(time_str, '%H:%M').time()
            except ValueError:
                return jsonify({'errors': ['Invalid time format (expected HH:MM)']}), 400

        # ── HARD CONFLICT CHECK ──
        # Reject if any active booking overlaps this date range for this cabin type.
        # Uses the interval overlap formula: A.start <= B.end AND A.end >= B.start
        conflict = Booking.query.filter(
            Booking.cabin_type == cabin_type,
            Booking.status.in_(['Pending', 'Confirmed']),
            Booking.start_date <= booking_end,
            Booking.end_date >= booking_start,
        ).first()

        if conflict:
            conflict_range = conflict.start_date.isoformat()
            if conflict.end_date != conflict.start_date:
                conflict_range += f" to {conflict.end_date.isoformat()}"
            return jsonify({
                'errors': [
                    f'Date range conflicts with an existing {conflict.status.lower()} booking '
                    f'({conflict_range}, {conflict.cabin_type}). '
                    f'Please choose different dates.'
                ],
                'conflict': {
                    'start_date': conflict.start_date.isoformat(),
                    'end_date': conflict.end_date.isoformat(),
                    'status': conflict.status,
                },
            }), 409

        # Duplicate submission guard (same user, same dates within 10 minutes)
        ten_mins_ago = datetime.now(timezone.utc) - timedelta(minutes=10)
        duplicate = Booking.query.filter(
            Booking.user_id == user.id,
            Booking.start_date == booking_start,
            Booking.end_date == booking_end,
            Booking.cabin_type == cabin_type,
            Booking.created_at >= ten_mins_ago,
        ).first()
        if duplicate:
            return jsonify({
                'message': 'You already have a booking request for these dates.',
                'booking': duplicate.to_dict(),
                'duplicate': True,
            }), 200

        # Create booking
        reference_id = generate_reference_id()
        booking = Booking(
            reference_id=reference_id,
            user_id=user.id,
            cabin_type=cabin_type,
            start_date=booking_start,
            end_date=booking_end,
            time=booking_time,
            purpose=purpose,
        )
        db.session.add(booking)
        db.session.commit()

        booking_dict = booking.to_dict()

        # Send confirmation emails
        send_booking_confirmation(booking_dict, user.email, user.name)

        return jsonify({
            'message': 'Booking created successfully!',
            'booking': booking_dict,
        }), 201

    # ──────────────────────────────────────
    # ADMIN ROUTES
    # ──────────────────────────────────────

    @app.route('/api/admin/bookings', methods=['GET'])
    @admin_required
    def admin_get_bookings(user):
        query = Booking.query

        # ── Filters ──
        # Multi-status: ?status=Pending,Confirmed
        status = request.args.get('status', '').strip()
        if status:
            status_list = [s.strip() for s in status.split(',') if s.strip()]
            if len(status_list) == 1:
                query = query.filter(Booking.status == status_list[0])
            elif status_list:
                query = query.filter(Booking.status.in_(status_list))

        # Cabin type: ?cabin_type=Office Cabin,Site Cabin
        cabin_type = request.args.get('cabin_type', '').strip()
        if cabin_type:
            types = [t.strip() for t in cabin_type.split(',') if t.strip()]
            if len(types) == 1:
                query = query.filter(Booking.cabin_type == types[0])
            elif types:
                query = query.filter(Booking.cabin_type.in_(types))

        # Payment status
        payment_status = request.args.get('payment_status', '').strip()
        if payment_status:
            ps_list = [p.strip() for p in payment_status.split(',') if p.strip()]
            if ps_list:
                query = query.filter(Booking.payment_status.in_(ps_list))

        # Date range
        date_from = request.args.get('date_from')
        if date_from:
            try:
                query = query.filter(Booking.start_date >= datetime.strptime(date_from, '%Y-%m-%d').date())
            except ValueError:
                pass

        date_to = request.args.get('date_to')
        if date_to:
            try:
                query = query.filter(Booking.start_date <= datetime.strptime(date_to, '%Y-%m-%d').date())
            except ValueError:
                pass

        # Search (free-text across multiple fields)
        search = request.args.get('search', '').strip()
        if search:
            query = query.join(User).filter(
                (User.name.ilike(f'%{search}%')) |
                (User.email.ilike(f'%{search}%')) |
                (User.phone.ilike(f'%{search}%')) |
                (Booking.reference_id.ilike(f'%{search}%'))
            )

        # ── Sorting ──
        sort_by = request.args.get('sort_by', 'created_at').strip()
        sort_order = request.args.get('sort_order', 'desc').strip().lower()

        sort_columns = {
            'reference_id': Booking.reference_id,
            'start_date': Booking.start_date,
            'date': Booking.start_date,
            'status': Booking.status,
            'cabin_type': Booking.cabin_type,
            'created_at': Booking.created_at,
        }
        sort_col = sort_columns.get(sort_by, Booking.created_at)
        if sort_order == 'asc':
            query = query.order_by(sort_col.asc())
        else:
            query = query.order_by(sort_col.desc())

        # ── Pagination ──
        page = request.args.get('page', 1, type=int)
        page_size = request.args.get('page_size', 50, type=int)
        page_size = min(page_size, 100)  # Cap at 100

        total = query.count()
        pages = (total + page_size - 1) // page_size  # ceil division
        bookings = query.offset((page - 1) * page_size).limit(page_size).all()

        return jsonify({
            'bookings': [b.to_dict() for b in bookings],
            'total': total,
            'page': page,
            'page_size': page_size,
            'pages': pages,
        })

    @app.route('/api/admin/bookings/<int:booking_id>', methods=['PATCH'])
    @admin_required
    def admin_update_booking(user, booking_id):
        booking = Booking.query.get(booking_id)
        if not booking:
            return jsonify({'error': 'Booking not found'}), 404

        data = request.get_json() or {}

        # Status update
        new_status = data.get('status')
        if new_status:
            valid_statuses = ['Pending', 'Confirmed', 'Completed', 'Cancelled']
            if new_status not in valid_statuses:
                return jsonify({'error': f'Invalid status. Must be one of: {valid_statuses}'}), 400
            old_status = booking.status
            booking.status = new_status
            booking.status_updated_at = datetime.now(timezone.utc)

        # Payment status update
        new_payment = data.get('payment_status')
        if new_payment:
            valid_payment = ['Pending', 'Paid']
            if new_payment not in valid_payment:
                return jsonify({'error': f'Invalid payment status. Must be one of: {valid_payment}'}), 400
            booking.payment_status = new_payment

        db.session.commit()

        # Notify customer of status change
        if new_status and old_status != new_status:
            send_booking_status_update(
                booking.to_dict(),
                booking.user.email,
                booking.user.name,
            )

        return jsonify({
            'message': 'Booking updated successfully',
            'booking': booking.to_dict(),
        })

    @app.route('/api/admin/queries', methods=['GET'])
    @admin_required
    def admin_get_queries(user):
        query = Query.query

        # Multi-status filter
        status = request.args.get('status', '').strip()
        if status:
            status_list = [s.strip() for s in status.split(',') if s.strip()]
            if len(status_list) == 1:
                query = query.filter(Query.status == status_list[0])
            elif status_list:
                query = query.filter(Query.status.in_(status_list))

        # Date range (on created_at)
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

        # Search
        search = request.args.get('search', '').strip()
        if search:
            query = query.filter(
                (Query.name.ilike(f'%{search}%')) |
                (Query.email.ilike(f'%{search}%')) |
                (Query.phone.ilike(f'%{search}%'))
            )

        # Sorting
        sort_by = request.args.get('sort_by', 'created_at').strip()
        sort_order = request.args.get('sort_order', 'desc').strip().lower()

        sort_columns = {
            'name': Query.name,
            'status': Query.status,
            'created_at': Query.created_at,
        }
        sort_col = sort_columns.get(sort_by, Query.created_at)
        if sort_order == 'asc':
            query = query.order_by(sort_col.asc())
        else:
            query = query.order_by(sort_col.desc())

        # Pagination
        page = request.args.get('page', 1, type=int)
        page_size = request.args.get('page_size', 50, type=int)
        page_size = min(page_size, 100)

        total = query.count()
        pages = (total + page_size - 1) // page_size
        queries = query.offset((page - 1) * page_size).limit(page_size).all()

        return jsonify({
            'queries': [q.to_dict() for q in queries],
            'total': total,
            'page': page,
            'page_size': page_size,
            'pages': pages,
        })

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
    # ADMIN STATS / ANALYTICS
    # ──────────────────────────────────────

    @app.route('/api/admin/stats/summary', methods=['GET'])
    @admin_required
    def admin_stats_summary(user):
        """Return summary KPI statistics."""
        total_bookings = Booking.query.count()
        pending = Booking.query.filter_by(status='Pending').count()
        confirmed = Booking.query.filter_by(status='Confirmed').count()
        completed = Booking.query.filter_by(status='Completed').count()
        cancelled = Booking.query.filter_by(status='Cancelled').count()
        payment_pending = Booking.query.filter_by(payment_status='Pending').count()
        payment_paid = Booking.query.filter_by(payment_status='Paid').count()
        total_queries = Query.query.count()
        new_queries = Query.query.filter_by(status='New').count()
        total_users = User.query.filter_by(is_admin=False).count()

        return jsonify({
            'total_bookings': total_bookings,
            'pending_bookings': pending,
            'confirmed_bookings': confirmed,
            'completed_bookings': completed,
            'cancelled_bookings': cancelled,
            'payment_pending': payment_pending,
            'payment_paid': payment_paid,
            'total_queries': total_queries,
            'new_queries': new_queries,
            'total_users': total_users,
            'revenue_note': (
                'Monetary revenue tracking is not available. '
                'No pricing data exists in the system. '
                'Payment status shows Pending vs Paid counts only.'
            ),
        })

    @app.route('/api/admin/stats/bookings-by-month', methods=['GET'])
    @admin_required
    def admin_stats_by_month(user):
        """Return booking counts grouped by month for the trailing 6 months."""
        six_months_ago = (datetime.now().date().replace(day=1) - timedelta(days=180)).replace(day=1)

        results = db.session.query(
            func.strftime('%Y-%m', Booking.start_date).label('month'),
            func.count(Booking.id).label('count'),
        ).filter(
            Booking.start_date >= six_months_ago,
        ).group_by(
            func.strftime('%Y-%m', Booking.start_date)
        ).order_by(
            func.strftime('%Y-%m', Booking.start_date)
        ).all()

        return jsonify({
            'months': [{'month': r.month, 'count': r.count} for r in results],
        })

    @app.route('/api/admin/stats/bookings-by-cabin-type', methods=['GET'])
    @admin_required
    def admin_stats_by_cabin_type(user):
        """Return booking counts grouped by cabin type."""
        total = Booking.query.count()
        results = db.session.query(
            Booking.cabin_type,
            func.count(Booking.id).label('count'),
        ).group_by(Booking.cabin_type).order_by(func.count(Booking.id).desc()).all()

        data = []
        for r in results:
            percentage = round((r.count / total) * 100, 1) if total > 0 else 0
            data.append({
                'cabin_type': r.cabin_type,
                'count': r.count,
                'percentage': percentage,
            })

        return jsonify({'cabin_types': data, 'total': total})

    @app.route('/api/admin/stats/recent-activity', methods=['GET'])
    @admin_required
    def admin_stats_recent_activity(user):
        """Return the last 20 events derived from existing timestamps.

        Combines:
        - Bookings created
        - Bookings with status changes (status_updated_at != created_at)
        - Queries created
        - Users registered
        """
        now = datetime.now(timezone.utc)
        events = []

        # Recent bookings created
        recent_bookings = Booking.query.order_by(
            Booking.created_at.desc()
        ).limit(15).all()

        for b in recent_bookings:
            events.append({
                'type': 'booking_created',
                'icon': 'calendar',
                'description': f'{b.user.name} booked {b.cabin_type} ({b.reference_id})',
                'timestamp': b.created_at.isoformat() if b.created_at else None,
                'time_ago': _time_ago(b.created_at, now),
            })
            # If status was updated after creation, add a status change event
            if (b.status_updated_at and b.created_at and
                    b.status_updated_at > b.created_at + timedelta(seconds=5)):
                events.append({
                    'type': 'status_changed',
                    'icon': 'refresh',
                    'description': f'{b.reference_id} status changed to {b.status}',
                    'timestamp': b.status_updated_at.isoformat(),
                    'time_ago': _time_ago(b.status_updated_at, now),
                })

        # Recent queries
        recent_queries = Query.query.order_by(
            Query.created_at.desc()
        ).limit(10).all()

        for q in recent_queries:
            events.append({
                'type': 'query_submitted',
                'icon': 'message',
                'description': f'{q.name} submitted a query about {q.cabin_type or "general"}',
                'timestamp': q.created_at.isoformat() if q.created_at else None,
                'time_ago': _time_ago(q.created_at, now),
            })

        # Recent user registrations
        recent_users = User.query.filter_by(is_admin=False).order_by(
            User.created_at.desc()
        ).limit(5).all()

        for u in recent_users:
            events.append({
                'type': 'user_registered',
                'icon': 'user',
                'description': f'{u.name} created an account',
                'timestamp': u.created_at.isoformat() if u.created_at else None,
                'time_ago': _time_ago(u.created_at, now),
            })

        # Sort all events by timestamp descending, take top 20
        events.sort(key=lambda e: e.get('timestamp') or '', reverse=True)
        events = events[:20]

        return jsonify({'events': events})

    # ──────────────────────────────────────
    # HEALTH CHECK
    # ──────────────────────────────────────

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({'status': 'ok', 'message': 'Smart Portable Cabin API is running'})

    return app


def _time_ago(dt, now=None):
    """Return a human-readable 'time ago' string."""
    if not dt:
        return ''
    if now is None:
        now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    diff = now - dt
    seconds = int(diff.total_seconds())
    if seconds < 60:
        return 'just now'
    minutes = seconds // 60
    if minutes < 60:
        return f'{minutes}m ago'
    hours = minutes // 60
    if hours < 24:
        return f'{hours}h ago'
    days = hours // 24
    if days < 30:
        return f'{days}d ago'
    months = days // 30
    return f'{months}mo ago'


if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
