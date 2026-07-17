# Smart Portable Cabin — Email Notification Service
from flask import current_app
from flask_mail import Mail, Message

mail = Mail()


def _send_email(subject: str, recipients: list[str], body: str):
    """Internal helper to send an email. Fails silently if mail is not configured."""
    try:
        if not current_app.config.get('MAIL_USERNAME'):
            current_app.logger.warning(
                f"Mail not configured — skipping email: {subject} to {recipients}"
            )
            return
        msg = Message(subject=subject, recipients=recipients, body=body)
        mail.send(msg)
        current_app.logger.info(f"Email sent: {subject} to {recipients}")
    except Exception as e:
        current_app.logger.error(f"Failed to send email: {e}")


def send_query_notification_to_admin(query_data: dict):
    """Notify admin of a new query submission."""
    admin_email = current_app.config.get('ADMIN_EMAIL', '')
    if not admin_email:
        return
    body = (
        f"New Query Received!\n\n"
        f"Name: {query_data.get('name')}\n"
        f"Phone: {query_data.get('phone')}\n"
        f"Email: {query_data.get('email')}\n"
        f"City: {query_data.get('city', 'N/A')}\n"
        f"Cabin Type: {query_data.get('cabin_type', 'N/A')}\n"
        f"Message: {query_data.get('message', 'N/A')}\n\n"
        f"Please follow up at your earliest convenience."
    )
    _send_email("New Query — Smart Portable Cabin", [admin_email], body)


def send_query_confirmation_to_customer(query_data: dict):
    """Send a confirmation email to the customer after query submission."""
    customer_email = query_data.get('email')
    if not customer_email:
        return
    body = (
        f"Dear {query_data.get('name')},\n\n"
        f"Thank you for contacting Smart Portable Cabin!\n\n"
        f"We have received your enquiry and will get back to you shortly.\n\n"
        f"Your query details:\n"
        f"  Cabin Type: {query_data.get('cabin_type', 'N/A')}\n"
        f"  City: {query_data.get('city', 'N/A')}\n"
        f"  Message: {query_data.get('message', 'N/A')}\n\n"
        f"If you have any urgent questions, feel free to call us directly.\n\n"
        f"Best regards,\n"
        f"Smart Portable Cabin Team"
    )
    _send_email("We received your enquiry — Smart Portable Cabin", [customer_email], body)


def send_booking_confirmation(booking_data: dict, user_email: str, user_name: str):
    """Send booking confirmation with reference ID to the customer."""
    body = (
        f"Dear {user_name},\n\n"
        f"Your booking has been received!\n\n"
        f"Booking Reference: {booking_data.get('reference_id')}\n"
        f"Cabin Type: {booking_data.get('cabin_type')}\n"
        f"Date: {booking_data.get('date')}\n"
        f"Time: {booking_data.get('time')}\n"
        f"Purpose: {booking_data.get('purpose', 'N/A')}\n"
        f"Status: Pending\n\n"
        f"We will confirm your appointment shortly. You can track your booking\n"
        f"status by logging in to your account.\n\n"
        f"Best regards,\n"
        f"Smart Portable Cabin Team"
    )
    _send_email(
        f"Booking Confirmed — {booking_data.get('reference_id')}",
        [user_email],
        body,
    )
    # Also notify admin
    admin_email = current_app.config.get('ADMIN_EMAIL', '')
    if admin_email:
        admin_body = (
            f"New Booking Received!\n\n"
            f"Reference: {booking_data.get('reference_id')}\n"
            f"Customer: {user_name} ({user_email})\n"
            f"Cabin Type: {booking_data.get('cabin_type')}\n"
            f"Date: {booking_data.get('date')}\n"
            f"Time: {booking_data.get('time')}\n"
            f"Purpose: {booking_data.get('purpose', 'N/A')}\n"
        )
        _send_email(
            f"New Booking — {booking_data.get('reference_id')}",
            [admin_email],
            admin_body,
        )


def send_booking_status_update(booking_data: dict, user_email: str, user_name: str):
    """Notify customer when their booking status changes."""
    body = (
        f"Dear {user_name},\n\n"
        f"Your booking status has been updated.\n\n"
        f"Booking Reference: {booking_data.get('reference_id')}\n"
        f"New Status: {booking_data.get('status')}\n"
        f"Cabin Type: {booking_data.get('cabin_type')}\n"
        f"Date: {booking_data.get('date')}\n"
        f"Time: {booking_data.get('time')}\n\n"
        f"Log in to your account for full details.\n\n"
        f"Best regards,\n"
        f"Smart Portable Cabin Team"
    )
    _send_email(
        f"Booking Update — {booking_data.get('reference_id')}",
        [user_email],
        body,
    )
