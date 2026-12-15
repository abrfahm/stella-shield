import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from . import config


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    target = db_path or config.DB_PATH
    if os.environ.get("VERCEL") and not str(target).startswith("/tmp"):
        target = Path("/tmp") / target.name
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
    except sqlite3.OperationalError:
        pass
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


@contextmanager
def db_session(db_path: Path | None = None):
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Path | None = None) -> None:
    with db_session(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phone_masked TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'citizen',
                is_verified INTEGER NOT NULL DEFAULT 1,
                silent_trust_weight REAL NOT NULL DEFAULT 0.85,
                account_age_days INTEGER NOT NULL DEFAULT 120,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS entities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                blind_index TEXT UNIQUE NOT NULL,
                masked_display TEXT NOT NULL,
                demo_hint_label TEXT,
                entity_type TEXT NOT NULL,
                primary_provider TEXT NOT NULL DEFAULT 'bKash',
                authoritative_confirmed INTEGER NOT NULL DEFAULT 0,
                authoritative_source TEXT,
                is_synthetic INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_id INTEGER NOT NULL REFERENCES entities(id),
                reporter_id INTEGER NOT NULL REFERENCES users(id),
                provider TEXT NOT NULL,
                scam_category TEXT NOT NULL,
                incident_date TEXT NOT NULL,
                created_at TEXT NOT NULL,
                age_days_override REAL,
                amount_bdt REAL DEFAULT 0,
                narrative_redacted TEXT NOT NULL,
                money_sent INTEGER NOT NULL DEFAULT 1,
                reported_to_provider INTEGER NOT NULL DEFAULT 0,
                evidence_quality REAL NOT NULL DEFAULT 0.55,
                evidence_sha256 TEXT,
                evidence_dhash TEXT,
                evidence_image_url TEXT,
                ocr_extracted_summary TEXT,
                pii_redacted_count INTEGER NOT NULL DEFAULT 0,
                ai_scam_score REAL NOT NULL DEFAULT 0.0,
                linked_url_domain TEXT,
                linked_secondary_number TEXT,
                script_cluster_id TEXT,
                device_fingerprint TEXT NOT NULL DEFAULT 'dev-standard',
                status TEXT NOT NULL DEFAULT 'CORROBORATED',
                quarantine_reason TEXT
            );

            CREATE TABLE IF NOT EXISTS appeals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_id INTEGER NOT NULL REFERENCES entities(id),
                appellant_user_id INTEGER NOT NULL REFERENCES users(id),
                reason_type TEXT NOT NULL,
                explanation TEXT NOT NULL,
                counter_evidence_note TEXT,
                otp_verified INTEGER NOT NULL DEFAULT 1,
                status TEXT NOT NULL DEFAULT 'UNDER_REVIEW',
                moderator_note TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                actor_user_id INTEGER,
                actor_name TEXT NOT NULL,
                action_type TEXT NOT NULL,
                target_type TEXT NOT NULL,
                target_id INTEGER NOT NULL,
                summary TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                level TEXT NOT NULL,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                entity_masked TEXT,
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )
