"""Job management routes."""
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Job, JobStatus
from app.schemas import JobResponse, JobOptions
from app.storage import storage
from app.workers.tasks import process_pdf_task
import uuid
import json
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/jobs", response_model=JobResponse)
async def create_job(
    file: UploadFile = File(...),
    options: str = Form("{}"),
    db: AsyncSession = Depends(get_db)
):
    """Create a new PDF extraction job."""
    try:
        # Validate file type
        if not file.filename.endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Parse options
        try:
            options_dict = json.loads(options)
            job_options = JobOptions(**options_dict)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid options: {str(e)}")
        
        # Generate job ID
        job_id = str(uuid.uuid4())
        
        # Read file data
        file_data = await file.read()
        
        # Upload to storage
        object_name = f"uploads/{job_id}/{file.filename}"
        file_path = await storage.upload_file(
            file_data,
            object_name,
            content_type="application/pdf"
        )
        
        # Create job record
        job = Job(
            id=job_id,
            filename=file.filename,
            file_path=file_path,
            status=JobStatus.PENDING,
            options=job_options.model_dump()
        )
        
        db.add(job)
        await db.commit()
        await db.refresh(job)
        
        # Dispatch task to Celery (async)
        try:
            process_pdf_task.delay(job_id)
        except Exception as e:
            logger.error(f"Failed to dispatch task: {e}")
            # Continue anyway - job is created
        
        return job.to_dict()
        
    except Exception as e:
        logger.error(f"Error creating job: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(job_id: str, db: AsyncSession = Depends(get_db)):
    """Get job information."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return job.to_dict()


@router.get("/jobs", response_model=list[JobResponse])
async def list_jobs(
    limit: int = 20,
    offset: int = 0,
    db: AsyncSession = Depends(get_db)
):
    """List all jobs."""
    result = await db.execute(
        select(Job)
        .order_by(Job.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    jobs = result.scalars().all()
    return [job.to_dict() for job in jobs]


@router.delete("/jobs/{job_id}")
async def delete_job(job_id: str, db: AsyncSession = Depends(get_db)):
    """Delete a job and its results."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Delete files from storage
    try:
        # Delete uploaded file
        object_name = job.file_path.split('/', 1)[1]
        await storage.delete_file(object_name)
        
        # Delete result files if exists
        if job.result_path:
            result_object = job.result_path.split('/', 1)[1]
            await storage.delete_file(result_object)
    except Exception as e:
        logger.error(f"Error deleting files: {e}")
    
    # Delete job record
    await db.delete(job)
    await db.commit()
    
    return {"message": "Job deleted successfully"}

