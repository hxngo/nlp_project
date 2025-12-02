"""Initialize database on startup."""
import logging
from app.database import engine, Base

logger = logging.getLogger(__name__)


async def init_database():
    """Create all database tables if they don't exist."""
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables created successfully")
    except Exception as e:
        logger.error(f"Error creating database tables: {e}")
        raise

