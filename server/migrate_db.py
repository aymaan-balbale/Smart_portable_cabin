# Smart Portable Cabin — Database Migration Script
#
# Safely migrates the SQLite schema from the original single-date Booking model
# to the new date-range model with start_date, end_date, and payment_status.
#
# SAFE TO RUN MULTIPLE TIMES (idempotent).
# Run: python migrate_db.py

import sqlite3
import os
import sys

DB_PATH = os.path.join(os.path.dirname(__file__), 'smart_cabin.db')


def get_columns(cursor, table_name):
    """Return a set of column names for the given table."""
    cursor.execute(f"PRAGMA table_info({table_name})")
    return {row[1] for row in cursor.fetchall()}


def migrate():
    if not os.path.exists(DB_PATH):
        print(f"Database not found at {DB_PATH}")
        print("Run the Flask app first to create the database, then run this script.")
        sys.exit(1)

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    columns = get_columns(cursor, 'bookings')
    changes_made = []

    # ── Step 1: Rename 'date' → 'start_date' ──
    if 'date' in columns and 'start_date' not in columns:
        # SQLite 3.25.0+ supports ALTER TABLE RENAME COLUMN
        try:
            cursor.execute("ALTER TABLE bookings RENAME COLUMN date TO start_date")
            changes_made.append("Renamed 'date' -> 'start_date'")
        except sqlite3.OperationalError:
            # Fallback for older SQLite: create new table, copy data, swap
            print("SQLite version doesn't support RENAME COLUMN — using table rebuild...")
            cursor.execute("""
                CREATE TABLE bookings_new (
                    id INTEGER PRIMARY KEY,
                    reference_id VARCHAR(20) UNIQUE NOT NULL,
                    user_id INTEGER NOT NULL REFERENCES users(id),
                    cabin_type VARCHAR(50) NOT NULL,
                    start_date DATE NOT NULL,
                    time TIME,
                    purpose TEXT,
                    status VARCHAR(20) DEFAULT 'Pending',
                    status_updated_at DATETIME,
                    created_at DATETIME
                )
            """)
            cursor.execute("""
                INSERT INTO bookings_new
                    (id, reference_id, user_id, cabin_type, start_date, time, purpose, status, status_updated_at, created_at)
                SELECT
                    id, reference_id, user_id, cabin_type, date, time, purpose, status, status_updated_at, created_at
                FROM bookings
            """)
            cursor.execute("DROP TABLE bookings")
            cursor.execute("ALTER TABLE bookings_new RENAME TO bookings")
            changes_made.append("Rebuilt table: renamed 'date' -> 'start_date'")

        # Refresh columns after rename
        columns = get_columns(cursor, 'bookings')

    # ── Step 2: Add 'end_date' column ──
    if 'end_date' not in columns:
        cursor.execute("ALTER TABLE bookings ADD COLUMN end_date DATE")
        # Copy start_date → end_date for existing single-day bookings
        cursor.execute("UPDATE bookings SET end_date = start_date WHERE end_date IS NULL")
        changes_made.append("Added 'end_date' column (initialized from start_date)")

    # ── Step 3: Add 'payment_status' column ──
    if 'payment_status' not in columns:
        cursor.execute("ALTER TABLE bookings ADD COLUMN payment_status VARCHAR(20) DEFAULT 'Pending'")
        cursor.execute("UPDATE bookings SET payment_status = 'Pending' WHERE payment_status IS NULL")
        changes_made.append("Added 'payment_status' column (default: 'Pending')")

    conn.commit()

    # ── Summary ──
    if changes_made:
        print("Migration complete! Changes:")
        for change in changes_made:
            print(f"  + {change}")
    else:
        print("No migration needed — schema is already up to date.")

    # Show current schema
    cursor.execute("PRAGMA table_info(bookings)")
    print("\nCurrent 'bookings' schema:")
    for row in cursor.fetchall():
        print(f"  {row[1]:20s} {row[2]:15s} {'NOT NULL' if row[3] else 'NULLABLE':>10s}")

    # Show row count
    cursor.execute("SELECT COUNT(*) FROM bookings")
    count = cursor.fetchone()[0]
    print(f"\n  Total rows: {count}")

    conn.close()


if __name__ == '__main__':
    migrate()
