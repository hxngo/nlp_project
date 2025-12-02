# API 사양 (Draft)

## 1. 업로드 & Job 관리

### `POST /api/jobs`
- Body: `multipart/form-data` (`file`, `options`)
- Options 예시:
  ```json
  {
    "dpi": 200,
    "pages": "1-5,10",
    "top_p": 0.9,
    "temperature": 0.2
  }
  ```
- Response:
  ```json
  {
    "job_id": "uuid",
    "status": "PENDING"
  }
  ```

### `GET /api/jobs/{job_id}`
- Job 메타정보 + 현재 상태 + 완료 시 결과 요약

### `DELETE /api/jobs/{job_id}`
- Job 및 산출물 삭제

## 2. 추출 결과

### `GET /api/jobs/{job_id}/pages`
- 페이지별 JSON 목록 (파일 경로 / presigned URL)

### `GET /api/jobs/{job_id}/pages/{page_no}`
- 단일 페이지 JSON 반환

## 3. 그래프 & 배너

### `POST /api/graph`
- Body: 추출 JSON (하나 혹은 합쳐진 결과)
- Response:
  ```json
  {
    "nodes": [...],
    "links": [...],
    "meta": {...}
  }
  ```

### `POST /api/banner`
- Body: 그래프 요약 / 텍스트
- Response: 배너 타이틀, 본문, CTA, 색상 팔레트 등

## 4. 웹훅 (옵션)
- Job 완료/실패 알림 웹훅

