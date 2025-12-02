"""Synchronous database configuration for Celery workers."""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from app.config import settings

# Convert async URL to sync URL
sync_db_url = settings.DATABASE_URL.replace('postgresql+asyncpg://', 'postgresql://')

# Create sync engine for Celery workers
sync_engine = create_engine(
    sync_db_url,
    echo=settings.DEBUG,
    pool_pre_ping=True,
)

# Create sync session factory
SyncSessionLocal = sessionmaker(
    bind=sync_engine,
    autocommit=False,
    autoflush=False,
)


def get_sync_db() -> Session:
    """Get synchronous database session for Celery workers."""
    db = SyncSessionLocal()
    try:
        return db
    except Exception:
        db.close()
        raise

