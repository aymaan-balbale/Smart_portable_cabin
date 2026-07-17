# Smart Portable Cabin — Utility Helpers
from models import Booking, db


def generate_reference_id() -> str:
    """Generate a human-readable booking reference ID like SPC-00001."""
    last_booking = Booking.query.order_by(Booking.id.desc()).first()
    next_num = (last_booking.id + 1) if last_booking else 1
    return f"SPC-{next_num:05d}"
