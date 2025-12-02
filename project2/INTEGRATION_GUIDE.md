# 📚 Qwen 2.5 Omni 통합 가이드

## 🎯 개요

`project2` 시스템에 파인튜닝된 **Qwen 2.5 Omni** 모델을 통합하여 실제 PDF 처리를 수행합니다.

## 🏗️ 아키텍처

```
┌─────────────────┐         ┌──────────────────┐         ┌────────────────┐
│                 │         │                  │         │                │
│  Frontend       │────────▶│  Backend API     │────────▶│  PostgreSQL    │
│  (React + Vite) │         │  (FastAPI)       │         │  (Docker)      │
│                 │         │                  │         │                │
└─────────────────┘         └──────────────────┘         └────────────────┘
                                     │
                                     │ Task Queue
                                     ▼
                            ┌──────────────────┐         ┌────────────────┐
                            │                  │         │                │
                            │  Redis           │         │  MinIO         │
                            │  (Docker)        │         │  (Docker)      │
                            │                  │         │                │
                            └──────────────────┘         └────────────────┘
                                     │
                                     │ Celery Worker
                                     ▼
                            ┌──────────────────┐
                            │                  │
                            │  Celery Worker   │◄────────┐
                            │  (호스트)        │         │
                            │  + GPU Access    │         │
                            └──────────────────┘         │
                                     │                   │
                                     │ PDF Processing    │
                                     ▼                   │
                            ┌──────────────────┐         │
                            │                  │         │
                            │  Qwen 2.5 Omni   │─────────┘
                            │  (Fine-tuned)    │
                            │  + 8x H100 GPU   │
                            └──────────────────┘
```

## 🚀 시스템 시작 방법

### 1. Docker 서비스 시작

```bash
cd /raid/home/a202021038/workspace/projects/hong/project2
docker-compose up -d postgres redis minio backend frontend
```

### 2. Celery Worker 시작 (호스트에서 GPU 사용)

```bash
cd /raid/home/a202021038/workspace/projects/hong/project2
./scripts/run_celery_worker.sh
```

**백그라운드 실행:**
```bash
nohup ./scripts/run_celery_worker.sh > celery_worker.log 2>&1 &
```

**로그 확인:**
```bash
tail -f celery_worker.log
```

**워커 종료:**
```bash
pkill -f "celery -A app.workers.celery_app worker"
```

### 3. 프론트엔드 접속

```
http://localhost:3000
```

### 4. 백엔드 API 문서

```
http://localhost:8000/docs
```

## 📋 환경 변수 (`env.celery`)

Celery Worker는 다음 환경 변수를 사용합니다:

```bash
# Database (호스트에서 접근)
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5433/project2

# Redis (호스트에서 접근)
REDIS_URL=redis://localhost:6380/0
CELERY_BROKER_URL=redis://localhost:6380/0
CELERY_RESULT_BACKEND=redis://localhost:6380/1

# MinIO (호스트에서 접근)
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=project2-files
MINIO_SECURE=false

# Qwen 2.5 Omni 모델 경로
QWEN_MODEL_DIR=/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/mome_multi_dataset_model
QWEN_BASE_MODEL=/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni

# PDF Evaluation 스크립트
PDF_EVAL_SCRIPT=/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/pdf_eval.py

# CUDA 설정
CUDA_VISIBLE_DEVICES=0
```

## 🔧 PDF 처리 파이프라인

### 단계별 프로세스

1. **PDF 업로드** (0-10%)
   - 사용자가 PDF 파일 업로드
   - MinIO에 파일 저장
   - PostgreSQL에 Job 레코드 생성

2. **PDF 다운로드** (10-20%)
   - Celery Worker가 Job 수신
   - MinIO에서 PDF 다운로드

3. **Qwen 2.5 Omni 분석** (20-60%)
   - 파인튜닝된 모델로 각 페이지 분석
   - VL(Vision-Language) 모델로 텍스트/이미지 추출
   - 표/차트 데이터 구조화

4. **JSON 변환** (60-80%)
   - 추출된 데이터를 JSON 형식으로 변환
   - 페이지별 결과 저장

5. **그래프 생성** (80-95%)
   - JSON 데이터에서 노드/엣지 추출
   - 네트워크 그래프 데이터 생성

6. **결과 저장** (95-100%)
   - MinIO에 최종 결과 업로드
   - Job 상태를 COMPLETED로 변경

## 📊 모델 정보

- **베이스 모델**: Qwen 2.5 Omni (7B)
- **파인튜닝**: LoRA 어댑터 (`mome_multi_dataset_model`)
- **GPU**: 8x NVIDIA H100 80GB HBM3
- **용도**: PDF 테이블/차트 추출

## 🐛 문제 해결

### Celery Worker가 시작되지 않는 경우

```bash
# 환경 확인
python3 -c "import torch; print(f'CUDA: {torch.cuda.is_available()}')"
python3 -c "import celery; print('Celery OK')"
python3 -c "import transformers; print('Transformers OK')"

# 모델 파일 확인
ls -lh /raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/
```

### GPU 메모리 부족

```bash
# GPU 사용량 확인
nvidia-smi

# Celery worker를 concurrency=1로 실행 (이미 설정됨)
```

### Docker 서비스 확인

```bash
docker-compose ps
docker-compose logs backend
docker-compose logs postgres
docker-compose logs redis
docker-compose logs minio
```

## 📝 추가 개선 사항

- [ ] `network_graph_generator.py` 통합하여 더 정교한 그래프 생성
- [ ] 배너 생성 기능 추가
- [ ] 실시간 처리 진행률 WebSocket 업데이트
- [ ] 다중 논문 형식 지원 (ACL, AAAI, IEEE 등)

## 🎉 완료!

이제 시스템이 실제 Qwen 2.5 Omni 모델을 사용하여 PDF를 처리합니다!

