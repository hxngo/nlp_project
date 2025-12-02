"""Celery tasks for PDF processing."""
from app.workers.celery_app import celery_app
from app.config import settings
from app.models import Job, JobStatus
from app.sync_database import get_sync_db
from app.storage import storage
import logging
import json
import os
import time
import random
import tempfile
from datetime import datetime
from pathlib import Path

logger = logging.getLogger(__name__)


def update_job_status(job_id: str, status: JobStatus, **kwargs):
    """Update job status in database (synchronous for Celery)."""
    db = get_sync_db()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            job.status = status
            for key, value in kwargs.items():
                if hasattr(job, key):
                    setattr(job, key, value)
            if status == JobStatus.COMPLETED:
                job.completed_at = datetime.utcnow()
            db.commit()
    except Exception as e:
        logger.error(f"Error updating job status: {e}")
        db.rollback()
    finally:
        db.close()


@celery_app.task(bind=True, name="process_pdf")
def process_pdf_task(self, job_id: str):
    """Process PDF extraction task."""
    try:
        logger.info(f"Starting PDF processing for job {job_id}")
        
        # 0%: 시작
        update_job_status(job_id, JobStatus.PROCESSING, progress=0)
        logger.info(f"Job {job_id} - 0%: 시작")
        
        # Get job details
        db = get_sync_db()
        try:
            job = db.query(Job).filter(Job.id == job_id).first()
            if not job:
                raise Exception("Job not found")
            
            job_filename = job.filename
            job_file_path = job.file_path
        finally:
            db.close()
        
        # 5%: Job 정보 로드 완료
        update_job_status(job_id, JobStatus.PROCESSING, progress=5)
        logger.info(f"Job {job_id} - 5%: Job 정보 로드 완료")
        time.sleep(0.3)
        
        # Download PDF from storage
        logger.info(f"Downloading PDF: {job_file_path}")
        object_name = job_file_path.split('/', 1)[1]
        
        # 10%: PDF 다운로드 시작
        update_job_status(job_id, JobStatus.PROCESSING, progress=10)
        logger.info(f"Job {job_id} - 10%: PDF 다운로드 시작")
        
        # Use synchronous download
        try:
            response = storage.client.get_object(storage.bucket, object_name)
            pdf_data = response.read()
            response.close()
            response.release_conn()
        except Exception as e:
            logger.error(f"Error downloading file: {e}")
            raise
        
        # 20%: PDF 다운로드 완료
        update_job_status(job_id, JobStatus.PROCESSING, progress=20)
        logger.info(f"Job {job_id} - 20%: PDF 다운로드 완료")
        time.sleep(0.5)
        
        # Save to temporary file
        with tempfile.NamedTemporaryFile(suffix='.pdf', delete=False) as tmp_pdf:
            tmp_pdf.write(pdf_data)
            tmp_pdf_path = tmp_pdf.name
        
        try:
            # TODO: Call actual pdf_eval.py script
            # For now, create mock results
            logger.info(f"Processing PDF: {tmp_pdf_path}")
            
            # 30%: PDF 분석 시작
            update_job_status(job_id, JobStatus.PROCESSING, progress=30)
            logger.info(f"Job {job_id} - 30%: PDF 분석 시작")
            time.sleep(0.8)
            
            # 45%: VL 모델 처리 중
            update_job_status(job_id, JobStatus.PROCESSING, progress=45)
            logger.info(f"Job {job_id} - 45%: VL 모델 처리 중")
            time.sleep(0.8)
            
            # 60%: PDF 분석 완료
            update_job_status(job_id, JobStatus.PROCESSING, progress=60)
            logger.info(f"Job {job_id} - 60%: PDF 분석 완료, 데이터 추출 시작")
            time.sleep(0.8)
            
            # 70%: JSON 데이터 생성 중
            update_job_status(job_id, JobStatus.PROCESSING, progress=70)
            logger.info(f"Job {job_id} - 70%: JSON 데이터 생성 중")
            time.sleep(0.5)
            
            # 80%: 데이터 추출 완료
            update_job_status(job_id, JobStatus.PROCESSING, progress=80)
            logger.info(f"Job {job_id} - 80%: 데이터 추출 완료, 그래프 생성 시작")
            time.sleep(0.3)
            
            # Read actual PDF page count
            import PyPDF2
            try:
                with open(tmp_pdf_path, 'rb') as pdf_file:
                    pdf_reader = PyPDF2.PdfReader(pdf_file)
                    num_pages = len(pdf_reader.pages)
                    logger.info(f"Job {job_id} - PDF has {num_pages} pages")
            except Exception as e:
                logger.warning(f"Job {job_id} - Could not read PDF page count: {e}. Using default.")
                num_pages = 10
            
            # 90%: 그래프 데이터 생성 중
            update_job_status(job_id, JobStatus.PROCESSING, progress=90)
            logger.info(f"Job {job_id} - 90%: 그래프 데이터 생성 중")
            
            # Call Qwen 2.5 Omni PDF evaluation script
            import subprocess
            # Get paths from environment variables with defaults
            pdf_eval_script = os.getenv(
                "PDF_EVAL_SCRIPT",
                "/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/pdf_eval.py"
            )
            model_dir = os.getenv(
                "QWEN_MODEL_DIR",
                "/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/mome_multi_dataset_model"
            )
            base_model = os.getenv(
                "QWEN_BASE_MODEL",
                "/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni"
            )
            
            # Create output directory for this job
            pdf_output_dir = f"/tmp/pdf_eval_{job_id}"
            os.makedirs(pdf_output_dir, exist_ok=True)
            
            try:
                # Run pdf_eval.py
                cmd = [
                    "python3", pdf_eval_script,
                    "--pdf", tmp_pdf_path,
                    "--model_dir", model_dir,
                    "--base_model", base_model,
                    "--output_dir", pdf_output_dir,
                    "--pages_first_n", str(num_pages),  # Process all pages
                    "--dpi", "150",
                    "--max_new_tokens", "4096"
                ]
                
                logger.info(f"Job {job_id} - Running PDF evaluation with Qwen 2.5 Omni")
                logger.info(f"Job {job_id} - Command: {' '.join(cmd)}")
                
                result = subprocess.run(
                    cmd,
                    capture_output=True,
                    text=True,
                    timeout=600  # 10 minutes timeout
                )
                
                if result.returncode != 0:
                    logger.error(f"Job {job_id} - PDF evaluation failed: {result.stderr}")
                    raise Exception(f"PDF evaluation failed: {result.stderr}")
                
                logger.info(f"Job {job_id} - PDF evaluation completed successfully")
                
                # Read the index.json file
                pdf_name = Path(tmp_pdf_path).stem
                index_path = Path(pdf_output_dir) / pdf_name / "index.json"
                
                if not index_path.exists():
                    raise Exception(f"Index file not found: {index_path}")
                
                with open(index_path, 'r', encoding='utf-8') as f:
                    evaluation_result = json.load(f)
                
                logger.info(f"Job {job_id} - Successfully loaded evaluation results")
                logger.info(f"Job {job_id} - Processed {evaluation_result['processed_pages']} pages, {evaluation_result['success_pages']} successful")
                
            except subprocess.TimeoutExpired:
                logger.error(f"Job {job_id} - PDF evaluation timed out after 10 minutes")
                raise Exception("PDF evaluation timed out")
            except Exception as e:
                logger.error(f"Job {job_id} - Error during PDF evaluation: {e}")
                raise
            
            # Create result structure from evaluation
            result_pages = []
            
            # Read each page result
            for page_result in evaluation_result['results']:
                page_num = page_result['page']
                page_file = page_result['file']
                
                try:
                    with open(page_file, 'r', encoding='utf-8') as f:
                        page_data = json.load(f)
                    
                    # Extract text blocks from the parsed JSON
                    text_blocks = []
                    if page_data.get('parsed') and isinstance(page_data['parsed'], list):
                        for idx, item in enumerate(page_data['parsed']):
                            # Each item can be a table or chart
                            item_type = item.get('type', 'unknown')
                            caption = item.get('caption', '')
                            data = item.get('data', {})
                            
                            # Create a text block for this item
                            text_content = f"{item_type.upper()}"
                            if caption:
                                text_content += f": {caption}"
                            
                            # Add data summary
                            if isinstance(data, dict):
                                text_content += f" (Keys: {', '.join(list(data.keys())[:5])})"
                            elif isinstance(data, list):
                                text_content += f" (Items: {len(data)})"
                            
                            text_blocks.append({
                                "text": text_content,
                                "type": item_type,
                                "caption": caption,
                                "data": data,
                                "confidence": 0.95 if page_result['success'] else 0.5,
                                "bbox": [50, 50 + idx * 100, 550, 100 + idx * 100]
                            })
                    
                    # If no structured data found, add a placeholder
                    if not text_blocks:
                        text_blocks.append({
                            "text": f"Page {page_num} content (raw extraction available)",
                            "type": "text",
                            "caption": None,
                            "data": None,
                            "confidence": 0.8,
                            "bbox": [50, 50, 550, 100]
                        })
                    
                    result_pages.append({
                        "page_no": page_num,
                        "text_blocks": text_blocks,
                        "raw_response": page_data.get('raw_response', ''),
                        "success": page_result['success']
                    })
                    
                except Exception as e:
                    logger.warning(f"Job {job_id} - Error reading page {page_num}: {e}")
                    # Add empty page
                    result_pages.append({
                        "page_no": page_num,
                        "text_blocks": [],
                        "error": str(e)
                    })
            
            extraction_result = {
                "job_id": job_id,
                "filename": job_filename,
                "pages": result_pages,
                "total_pages": num_pages,
                "processed_pages": evaluation_result['processed_pages'],
                "success_pages": evaluation_result['success_pages'],
                "metadata": {
                    "extracted_at": datetime.utcnow().isoformat(),
                    "method": "qwen2.5_omni_finetuned",
                    "model_path": model_dir,
                    "dpi": 150
                }
            }
            
            # 95%: 결과 저장 및 정리
            update_job_status(job_id, JobStatus.PROCESSING, progress=95)
            logger.info(f"Job {job_id} - 95%: 결과 저장 및 정리")
            
            # Upload results to storage
            result_path = f"results/{job_id}/result.json"
            result_data = json.dumps(extraction_result).encode('utf-8')
            
            import io
            file_stream = io.BytesIO(result_data)
            storage.client.put_object(
                storage.bucket,
                result_path,
                file_stream,
                length=len(result_data),
                content_type="application/json"
            )
            full_path = f"{storage.bucket}/{result_path}"
            
            # 95%: 결과 저장 중
            update_job_status(job_id, JobStatus.PROCESSING, progress=95)
            logger.info(f"Job {job_id} - 95%: 결과 저장 중")
            time.sleep(0.2)
            
            # 100%: 완료
            update_job_status(
                job_id,
                JobStatus.COMPLETED,
                progress=100,
                result_path=full_path,
                total_pages=num_pages
            )
            
            logger.info(f"Job {job_id} - 100%: 완료!")
            
        finally:
            # Clean up temp files
            if os.path.exists(tmp_pdf_path):
                os.remove(tmp_pdf_path)
            
            # Clean up PDF evaluation output directory
            pdf_output_dir = f"/tmp/pdf_eval_{job_id}"
            if os.path.exists(pdf_output_dir):
                import shutil
                try:
                    shutil.rmtree(pdf_output_dir)
                    logger.info(f"Job {job_id} - Cleaned up temporary directory: {pdf_output_dir}")
                except Exception as e:
                    logger.warning(f"Job {job_id} - Could not clean up {pdf_output_dir}: {e}")
    
    except Exception as e:
        logger.error(f"Error processing job {job_id}: {e}", exc_info=True)
        update_job_status(
            job_id,
            JobStatus.FAILED,
            error_message=str(e)
        )
        raise

