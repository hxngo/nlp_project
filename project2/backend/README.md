# Backend Plan

## 1. Structure (제안)
```
backend/
  app/
    __init__.py
    main.py          # FastAPI entry
    routes/
      jobs.py
      results.py
      graph.py
      banner.py
    services/
      pdf_extractor.py
      graph_builder.py
      banner_builder.py
    workers/
      tasks.py       # Celery tasks
  tests/
  requirements.txt
  pyproject.toml
```

## 2. 주요 기능
- PDF 업로드 → MinIO/S3 저장
- Job 생성 및 상태 저장 (PostgreSQL)
- Celery Worker가 `pdf_eval.py` 실행
- 추출 결과를 가공하여 DB/S3에 저장
- 결과 API에서 페이지 JSON, 그래프, 배너 데이터 제공

## 3. TODO
- [ ] FastAPI 앱 스켈레톤 생성
- [ ] Job 모델/스키마 정의
- [ ] Celery task + Redis 연결
- [ ] `pdf_eval.py` 호출 래퍼 작성
- [ ] 결과 파서 & 그래프/배너 빌더 모듈화

