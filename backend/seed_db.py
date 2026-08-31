#!/usr/bin/env python3
"""
Initialize database tables only
Usage: python seed_db.py
"""

from app import create_app
from models import db

def seed_database():
    """Initialize database tables only"""
    app = create_app('development')
    
    with app.app_context():
        # Create tables
        print("Creating database tables...")
        db.create_all()
        
        print("\n[SUCCESS] Database tables created successfully!")
        print("\nNext steps:")
        print("-" * 50)
        print("1. Run: pg_dump -U blood_user -h localhost blood_bank_db > backup.sql")
        print("   (on your current laptop to backup existing data)")
        print("\n2. Transfer backup.sql to new laptop")
        print("\n3. Run: psql -U blood_user -h localhost blood_bank_db < backup.sql")
        print("   (on new laptop to restore all your real data)")
        print("-" * 50)

if __name__ == '__main__':
    seed_database()
