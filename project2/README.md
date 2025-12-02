# project2 – End-to-End PDF → JSON → Graph/Banner 시스템

`project2`는 PDF 문서에서 멀티모달 정보를 추출하고, 이를 기반으로 네트워크 그래프와 배너(요약 콘텐츠)를 자동 생성하는 **통합 UI/서비스**입니다.

## 📦 구성 개요

| 구성요소 | 설명 |
| --- | --- |
| `docs/` | 시스템 아키텍처, API, UI 흐름에 대한 상세 문서 |
| `backend/` | FastAPI 기반 API, 추출 파이프라인, Job 관리 코드 |
| `frontend/` | React + Vite 기반 업로드/상태/그래프/배너 UI |
| `scripts/` | 로컬 실행, 배포, 데이터 파이프라인 스크립트 |

## 🔄 목표 파이프라인

1. **PDF 업로드 & Job 생성** – 사용자가 UI에서 PDF를 업로드하면 Job ID 발급
2. **추출 파이프라인 실행** – `pdf_eval.py` 기반 PDF → JSON 변환 (페이지 범위, DPI 등 옵션 지원)
3. **결과 가공** – 네트워크 그래프 노드/엣지 데이터 및 배너 텍스트 후보 생성
4. **UI 표시 & 편집** – 그래프 시각화, 배너 프리뷰/커스터마이징, 결과 다운로드
5. **저장 & 배포** – JSON/PNG/HTML 등 산출물을 저장하거나 외부 시스템(CMS 등)으로 전달

## 🛠️ 기술 스택

### Backend
- FastAPI (Python) - REST API
- SQLAlchemy + PostgreSQL - 데이터베이스
- Celery + Redis - 비동기 작업 큐
- MinIO - 파일 스토리지 (S3 호환)

### Frontend
- React 18 + TypeScript
- Vite - 빌드 도구
- Chakra UI - UI 컴포넌트
- React Query - 서버 상태 관리
- Cytoscape.js - 그래프 시각화
- React Dropzone - 파일 업로드

### Infrastructure
- Docker + Docker Compose
- PostgreSQL 15
- Redis 7
- MinIO

## 🚀 빠른 시작

### 1. 필수 요구사항
- Docker 20.10+
- Docker Compose 2.0+
- Python 3.11+ (로컬 개발 시)
- Node.js 20+ (로컬 개발 시)

### 2. 개발 환경 실행

**간단한 방법 (추천):**
```bash
make dev
```

**또는 스크립트 직접 실행:**
```bash
bash scripts/run_dev.sh
```

이 명령은 다음을 자동으로 수행합니다:
- PostgreSQL, Redis, MinIO 시작
- 데이터베이스 스키마 초기화
- 백엔드 API 서버 시작
- Celery Worker 시작
- 프론트엔드 개발 서버 시작

### 3. 접속 주소

실행 후 다음 주소로 접속할 수 있습니다:

| 서비스 | URL | 설명 |
| --- | --- | --- |
| 🌐 Frontend | http://localhost:3000 | 메인 웹 애플리케이션 |
| 🔧 Backend API | http://localhost:8000 | REST API 서버 |
| 📚 API Docs | http://localhost:8000/docs | Swagger UI 문서 |
| 💾 MinIO Console | http://localhost:9001 | 파일 스토리지 관리 (minioadmin/minioadmin) |

### 4. 종료 및 정리

**서비스 중지:**
```bash
make stop
# 또는
bash scripts/stop_dev.sh
```

**완전 정리 (볼륨 포함):**
```bash
make clean
# 또는
bash scripts/clean.sh
```

## 📖 주요 기능

### 1. PDF 업로드
- 드래그 앤 드롭 또는 클릭하여 PDF 파일 업로드
- 추출 옵션 설정 (DPI, 페이지 범위, AI 파라미터 등)
- 실시간 업로드 진행 상태 표시

### 2. Job 관리
- 업로드된 PDF의 처리 상태 실시간 모니터링
- Job 목록 조회 및 상세 정보 확인
- 완료된 Job의 결과 확인 및 다운로드

### 3. 그래프 시각화
- 추출된 데이터를 네트워크 그래프로 시각화
- 인터랙티브한 노드 및 엣지 탐색
- PNG 이미지로 내보내기

### 4. 배너 생성 및 편집
- AI 기반 자동 배너 콘텐츠 생성
- 제목, 본문, CTA 커스터마이징
- 다양한 스타일 프리셋 제공
- JSON 형식으로 내보내기

## 📁 프로젝트 구조

```
project2/
├── backend/                 # FastAPI 백엔드
│   ├── app/
│   │   ├── routes/         # API 라우트
│   │   ├── workers/        # Celery 태스크
│   │   ├── models.py       # DB 모델
│   │   ├── schemas.py      # Pydantic 스키마
│   │   └── main.py         # 앱 진입점
│   ├── requirements.txt    # Python 의존성
│   └── Dockerfile
├── frontend/               # React 프론트엔드
│   ├── src/
│   │   ├── api/           # API 클라이언트
│   │   ├── components/    # React 컴포넌트
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── types/         # TypeScript 타입
│   │   └── App.tsx
│   ├── package.json
│   └── Dockerfile
├── docs/                   # 문서
│   ├── architecture.md
│   ├── api_spec.md
│   └── ui_flow.md
├── scripts/                # 유틸리티 스크립트
│   ├── run_dev.sh
│   ├── stop_dev.sh
│   ├── clean.sh
│   └── init_db.py
├── docker-compose.yml
├── Makefile
└── README.md
```

## 🔧 개발 가이드

### 백엔드 개발

```bash
cd backend

# 가상환경 생성
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 의존성 설치
pip install -r requirements.txt

# 로컬 실행 (개발 모드)
uvicorn app.main:app --reload
```

### 프론트엔드 개발

```bash
cd frontend

# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# 빌드
npm run build
```

### 데이터베이스 초기화

```bash
python scripts/init_db.py
```

## 🗺️ 진행 상황

- [x] 디렉터리 초기화 및 시스템 문서 초안 준비
- [x] 백엔드 API 스켈레톤 작성
- [x] 프런트엔드 업로드/상태 UI 프로토타입
- [x] 그래프 & 배너 구성요소 통합
- [x] Docker Compose 설정 및 실행 스크립트
- [ ] PDF 추출 파이프라인 실제 연동
- [ ] 그래프 생성 로직 고도화
- [ ] 배너 생성 AI 모델 통합
- [ ] 프로덕션 배포 설정

## 📝 API 문서

서버 실행 후 http://localhost:8000/docs 에서 Swagger UI를 통해 전체 API 문서를 확인할 수 있습니다.

### 주요 엔드포인트

- `POST /api/jobs` - 새 PDF 추출 Job 생성
- `GET /api/jobs` - Job 목록 조회
- `GET /api/jobs/{job_id}` - Job 상세 정보
- `GET /api/jobs/{job_id}/pages` - 페이지별 결과 조회
- `POST /api/graph` - 그래프 데이터 생성
- `POST /api/banner` - 배너 콘텐츠 생성

## 🤝 기여

이 프로젝트는 PDF 문서 처리 및 시각화를 위한 통합 솔루션입니다. 
기여하고 싶으시다면 이슈를 만들거나 풀 리퀘스트를 보내주세요.

## 📄 라이선스

이 프로젝트는 내부 사용을 위한 것입니다.

---

**문제 발생 시:**
- 로그 확인: `docker-compose logs -f`
- 특정 서비스 로그: `docker-compose logs -f backend`
- 컨테이너 재시작: `docker-compose restart backend`
