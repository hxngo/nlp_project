"""Storage service for file management using MinIO."""
from minio import Minio
from minio.error import S3Error
from app.config import settings
import io
from typing import Optional
import logging

logger = logging.getLogger(__name__)


class StorageService:
    """Service for managing file storage with MinIO."""
    
    def __init__(self):
        """Initialize MinIO client."""
        self.client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=settings.MINIO_SECURE
        )
        self.bucket = settings.MINIO_BUCKET
        self._ensure_bucket()
    
    def _ensure_bucket(self):
        """Ensure the bucket exists."""
        try:
            if not self.client.bucket_exists(self.bucket):
                self.client.make_bucket(self.bucket)
                logger.info(f"Created bucket: {self.bucket}")
        except S3Error as e:
            logger.error(f"Error ensuring bucket: {e}")
            raise
    
    async def upload_file(self, file_data: bytes, object_name: str, content_type: str = "application/octet-stream") -> str:
        """Upload file to storage."""
        try:
            file_stream = io.BytesIO(file_data)
            self.client.put_object(
                self.bucket,
                object_name,
                file_stream,
                length=len(file_data),
                content_type=content_type
            )
            return f"{self.bucket}/{object_name}"
        except S3Error as e:
            logger.error(f"Error uploading file: {e}")
            raise
    
    async def download_file(self, object_name: str) -> bytes:
        """Download file from storage."""
        try:
            response = self.client.get_object(self.bucket, object_name)
            data = response.read()
            response.close()
            response.release_conn()
            return data
        except S3Error as e:
            logger.error(f"Error downloading file: {e}")
            raise
    
    def get_presigned_url(self, object_name: str, expires: int = 3600) -> str:
        """Get presigned URL for file access."""
        try:
            from datetime import timedelta
            url = self.client.presigned_get_object(
                self.bucket,
                object_name,
                expires=timedelta(seconds=expires)
            )
            return url
        except S3Error as e:
            logger.error(f"Error generating presigned URL: {e}")
            raise
    
    async def delete_file(self, object_name: str):
        """Delete file from storage."""
        try:
            self.client.remove_object(self.bucket, object_name)
        except S3Error as e:
            logger.error(f"Error deleting file: {e}")
            raise


# Global storage instance
storage = StorageService()

