# Scripts

| 스크립트 | 설명 |
| --- | --- |
| `run_dev.sh` (TODO) | Backend + Frontend + Worker를 로컬에서 동시에 실행 |
| `seed_example.sh` (TODO) | 예시 PDF를 업로드해 파이프라인 테스트 |

## 작성 예정
1. `run_dev.sh`
   ```bash
   #!/usr/bin/env bash
   docker compose up api worker redis minio
   ```
2. `seed_example.sh`
   ```bash
   curl -F file=@../sample.pdf http://localhost:8000/api/jobs
   ```

