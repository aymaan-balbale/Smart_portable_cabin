# Smart Portable Cabin — Configuration
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Application configuration loaded from environment variables."""
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    # Database
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URI', f'sqlite:///{os.path.join(BASE_DIR, "smart_cabin.db")}'
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Admin defaults
    ADMIN_EMAIL = os.getenv('ADMIN_EMAIL', 'aymaanbalbale06@gmail.com')
    ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'changeme123')
    ADMIN_NAME = os.getenv('ADMIN_NAME', 'Admin')
    
    # Mail configuration
    MAIL_SERVER = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
    MAIL_PORT = int(os.getenv('MAIL_PORT', 587))
    MAIL_USE_TLS = os.getenv('MAIL_USE_TLS', 'true').lower() == 'true'
    MAIL_USERNAME = os.getenv('MAIL_USERNAME', '')
    MAIL_PASSWORD = os.getenv('MAIL_PASSWORD', '')
    MAIL_DEFAULT_SENDER = os.getenv('MAIL_DEFAULT_SENDER', 'noreply@smartportablecabin.com')
    
    # Rate limiting
    RATELIMIT_DEFAULT = "200 per day"
    RATELIMIT_STORAGE_URI = "memory://"
    
    # JWT
    JWT_EXPIRATION_HOURS = int(os.getenv('JWT_EXPIRATION_HOURS', 24))

    # CORS — allowed origins for cross-origin API requests
    # In production, the React frontend is on GitHub Pages and calls the Flask
    # backend through ngrok. Both origins must be explicitly allowed.
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', ','.join([
        'http://localhost:3000',                          # Vite dev server
        'http://localhost:5000',                          # Direct Flask access
        'https://aymaan-balbale.github.io',              # GitHub Pages
        # ┌────────────────────────────────────────────────────────────────┐
        # │  REPLACE with your reserved ngrok domain once you have one    │
        # └────────────────────────────────────────────────────────────────┘
        'https://YOUR-SUBDOMAIN.ngrok-free.app',          # ngrok tunnel
    ])).split(',')

