"""Pydantic schemas for request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from app.models import JobStatus


class JobOptions(BaseModel):
    """Options for PDF extraction job."""
    dpi: Optional[int] = Field(default=200, ge=72, le=600)
    pages: Optional[str] = Field(default=None, description="Page range (e.g., '1-5,10')")
    top_p: Optional[float] = Field(default=0.9, ge=0.0, le=1.0)
    temperature: Optional[float] = Field(default=0.2, ge=0.0, le=2.0)


class JobCreate(BaseModel):
    """Job creation request."""
    options: Optional[JobOptions] = JobOptions()


class JobResponse(BaseModel):
    """Job information response."""
    job_id: str
    filename: str
    status: str
    options: Dict[str, Any]
    progress: int
    total_pages: Optional[int]
    error_message: Optional[str]
    created_at: Optional[str]
    updated_at: Optional[str]
    completed_at: Optional[str]


class PageInfo(BaseModel):
    """Page information."""
    page_no: int
    file_path: str
    url: Optional[str]


class GraphNode(BaseModel):
    """Graph node data."""
    id: str
    label: str
    type: Optional[str]
    properties: Optional[Dict[str, Any]]


class GraphLink(BaseModel):
    """Graph link/edge data."""
    source: str
    target: str
    label: Optional[str]
    weight: Optional[float]


class GraphResponse(BaseModel):
    """Graph generation response."""
    nodes: List[GraphNode]
    links: List[GraphLink]
    meta: Optional[Dict[str, Any]]


class BannerRequest(BaseModel):
    """Banner generation request."""
    text: str
    style: Optional[str] = "default"


class BannerResponse(BaseModel):
    """Banner generation response."""
    title: str
    body: str
    cta: Optional[str]
    color_palette: Optional[Dict[str, str]]

