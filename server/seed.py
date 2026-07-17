# Smart Portable Cabin — Database Seeder
# Run this once to create the admin account and initialize the database.

from config import Config
from models import db, User
from auth import hash_password
from app import create_app


def seed():
    """Seed the database with the admin account."""
    app = create_app()
    with app.app_context():
        # Check if admin already exists
        admin = User.query.filter_by(is_admin=True).first()
        if admin:
            print(f"Admin account already exists: {admin.email}")
            return

        admin = User(
            name=Config.ADMIN_NAME,
            email=Config.ADMIN_EMAIL,
            phone='+910000000000',  # Placeholder — update in production
            password_hash=hash_password(Config.ADMIN_PASSWORD),
            is_admin=True,
        )
        db.session.add(admin)
        db.session.commit()
        print(f"Admin account created: {admin.email}")
        print(f"Default password: {Config.ADMIN_PASSWORD}")
        print("[WARNING] Change the default password immediately in production!")


if __name__ == '__main__':
    seed()
