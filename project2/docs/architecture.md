# 시스템 아키텍처 개요

```
┌────────────┐      ┌──────────────┐      ┌────────────────┐      ┌────────────┐
│    UI      │ ---> │ Upload/API   │ ---> │ Extraction Jobs │ ---> │ Result API │
└────────────┘      └──────────────┘      └────────────────┘      └────────────┘
     │                                                       │
     └────────────────────────────Graph/Banner Viewer────────┘
```

## 1. 구성 요소

| 모듈 | 설명 |
| --- | --- |
| **Client UI** | PDF 업로드, Job 상태 조회, 그래프/배너 편집 UI |
| **API Gateway (Flask/FastAPI)** | 인증/업로드/결과 조회 REST API |
| **Extraction Worker** | `pdf_eval.py` 기반 PDF→JSON 파이프라인 실행 (Celery + Redis 권장) |
| **Graph/Banner Engine** | JSON 결과를 네트워크 그래프와 요약 배너 데이터로 변환 |
| **Storage** | PDF 원본, 추출 JSON, 그래프 데이터, Job 메타정보 저장 (S3/MinIO + DB) |

## 2. 데이터 흐름

1. **Upload** – 사용자가 PDF 업로드 → 서버가 저장 후 Job 생성
2. **Job Dispatch** – Worker가 `pdf_eval.py` 호출 (페이지 옵션 등 전달)
3. **Parsing & Post Process** – JSON 결과를 그래프/배너 엔진에 전달하여 구조화
4. **Result Serve** – UI가 `/results/<job_id>` API로 JSON/그래프/배너 데이터를 획득
5. **Edit & Export** – UI에서 커스터마이징 후 저장/다운로드

## 3. 기술 스택 제안

| 영역 | 기술 |
| --- | --- |
| Frontend | React + Vite (또는 Next.js) / Tailwind/Chakra |
| Backend API | FastAPI (Python) + Uvicorn |
| Worker | Celery + Redis (또는 Dramatiq/RQ) |
| Storage | MinIO/S3 (파일), PostgreSQL (메타/Job), Redis (Queue) |
| Visualization | D3.js / Cytoscape.js / Visx |
| Banner Generation | 텍스트 템플릿 + 스타일 토큰 (또는 mini-LLM/Prompt) |

## 4. 배포 & 운영

- **Dev**: Docker Compose (API + Worker + Redis + MinIO)
- **Prod**: Kubernetes (Helm chart) 또는 managed container service
- **Observability**: Prometheus + Grafana, Sentry/ELK로 로그/에러 추적

