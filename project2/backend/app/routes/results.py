"""Results retrieval routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Job, JobStatus
from app.schemas import PageInfo
from app.storage import storage
import json
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/jobs/{job_id}/pages", response_model=list[PageInfo])
async def get_job_pages(job_id: str, db: AsyncSession = Depends(get_db)):
    """Get list of pages for a job."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status != JobStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    if not job.result_path:
        raise HTTPException(status_code=404, detail="No results available")
    
    # TODO: Implement actual page listing from results
    # For now, return mock data
    pages = []
    if job.total_pages:
        for i in range(1, job.total_pages + 1):
            page_path = f"results/{job_id}/page_{i}.json"
            pages.append({
                "page_no": i,
                "file_path": page_path,
                "url": storage.get_presigned_url(page_path)
            })
    
    return pages


@router.get("/jobs/{job_id}/pages/{page_no}")
async def get_page_json(job_id: str, page_no: int, db: AsyncSession = Depends(get_db)):
    """Get JSON data for a specific page."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status != JobStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    try:
        # Download page JSON from storage
        page_path = f"results/{job_id}/page_{page_no}.json"
        data = await storage.download_file(page_path)
        page_json = json.loads(data.decode('utf-8'))
        return page_json
    except Exception as e:
        logger.error(f"Error retrieving page: {e}")
        raise HTTPException(status_code=404, detail="Page not found")


@router.get("/jobs/{job_id}/results")
async def get_job_results(job_id: str, db: AsyncSession = Depends(get_db)):
    """Get complete results for a job."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status != JobStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    if not job.result_path:
        raise HTTPException(status_code=404, detail="No results available")
    
    try:
        # Download results from storage
        result_object = job.result_path.split('/', 1)[1]
        data = await storage.download_file(result_object)
        results = json.loads(data.decode('utf-8'))
        return results
    except Exception as e:
        logger.error(f"Error retrieving results: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve results")

