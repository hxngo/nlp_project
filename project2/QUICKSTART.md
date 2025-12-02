# 🚀 빠른 시작 가이드

이 가이드는 project2 시스템을 최대한 빠르게 실행하고 사용하는 방법을 안내합니다.

## ⚡ 5분 안에 시작하기

### 1단계: 필수 요구사항 확인

```bash
# Docker 버전 확인
docker --version    # 20.10 이상 필요

# Docker Compose 버전 확인
docker-compose --version  # 2.0 이상 필요
```

### 2단계: 개발 환경 실행

프로젝트 루트에서 다음 명령을 실행하세요:

```bash
make dev
```

또는

```bash
bash scripts/run_dev.sh
```

이 명령은 다음을 자동으로 수행합니다:
1. ✅ PostgreSQL 데이터베이스 시작
2. ✅ Redis 캐시 시작
3. ✅ MinIO 파일 스토리지 시작
4. ✅ 데이터베이스 스키마 초기화
5. ✅ FastAPI 백엔드 서버 시작
6. ✅ Celery Worker 시작
7. ✅ React 프론트엔드 서버 시작

### 3단계: 웹 브라우저로 접속

**메인 애플리케이션:**
- 🌐 http://localhost:3000

**백엔드 API 문서:**
- 📚 http://localhost:8000/docs

**파일 스토리지 관리:**
- 💾 http://localhost:9001 (ID: minioadmin, PW: minioadmin)

## 📖 사용 방법

### 1. PDF 파일 업로드

1. http://localhost:3000 접속
2. 좌측 "PDF 업로드" 패널에 PDF 파일 드래그 앤 드롭
3. 필요시 추출 옵션 조정:
   - **DPI**: 이미지 해상도 (기본: 200)
   - **페이지 범위**: 특정 페이지만 추출 (예: "1-5,10")
   - **Top P**: AI 샘플링 파라미터
   - **Temperature**: AI 생성 다양성

### 2. 작업 상태 모니터링

- 우측 "작업 목록" 패널에서 실시간 진행 상태 확인
- 상태 표시:
  - 🟢 **완료**: 추출 완료, 결과 확인 가능
  - 🔵 **처리 중**: 현재 추출 진행 중
  - ⚪ **대기 중**: 처리 대기열에 있음
  - 🔴 **실패**: 오류 발생

### 3. 결과 확인

1. 완료된 작업의 "👁️" (눈) 아이콘 클릭
2. 결과 워크스페이스에서 다음 탭 확인:
   - **그래프**: 네트워크 그래프 시각화
   - **배너**: 자동 생성된 배너 콘텐츠
   - **원본 데이터**: 추출된 JSON 데이터

### 4. 그래프 시각화

- **노드 드래그**: 그래프 레이아웃 조정
- **줌 인/아웃**: 마우스 휠 사용
- **다운로드**: "PNG 다운로드" 버튼 클릭

### 5. 배너 편집

1. **스타일 선택**: 기본/다크/자연 중 선택
2. **내용 편집**: 제목, 본문, CTA 수정
3. **미리보기**: 하단에서 실시간 확인
4. **다운로드**: "JSON 다운로드" 버튼 클릭

## 🛑 종료 방법

### 서비스 중지
```bash
make stop
```

### 완전 정리 (데이터 포함)
```bash
make clean
```

## 🔍 로그 확인

### 전체 서비스 로그
```bash
make logs
```

### 특정 서비스 로그
```bash
docker-compose logs -f backend      # 백엔드
docker-compose logs -f frontend     # 프론트엔드
docker-compose logs -f celery_worker  # 작업 큐
```

## ⚠️ 문제 해결

### 포트 충돌
다른 서비스가 이미 포트를 사용 중인 경우:
```bash
# 포트 확인
lsof -i :3000  # 프론트엔드
lsof -i :8000  # 백엔드
lsof -i :5432  # PostgreSQL

# 해당 프로세스 종료 후 다시 시작
```

### Docker 관련 문제
```bash
# Docker 재시작
sudo systemctl restart docker

# Docker Compose 재빌드
docker-compose down
docker-compose up --build
```

### 데이터베이스 초기화 실패
```bash
# 수동으로 데이터베이스 초기화
python3 scripts/init_db.py
```

## 💡 유용한 명령어

| 명령어 | 설명 |
| --- | --- |
| `make dev` | 개발 환경 시작 |
| `make stop` | 서비스 중지 |
| `make clean` | 완전 정리 |
| `make init` | DB 초기화 |
| `make logs` | 로그 보기 |
| `docker-compose ps` | 컨테이너 상태 확인 |
| `docker-compose restart backend` | 백엔드 재시작 |

## 📚 추가 문서

- [전체 README](./README.md) - 자세한 프로젝트 정보
- [아키텍처 문서](./docs/architecture.md) - 시스템 구조
- [API 명세](./docs/api_spec.md) - REST API 상세
- [UI 흐름도](./docs/ui_flow.md) - 사용자 인터페이스

## 🎯 다음 단계

1. ✅ 시스템 실행 완료
2. 📄 샘플 PDF 파일 업로드 테스트
3. 🔍 추출된 그래프 확인
4. ✏️ 배너 콘텐츠 커스터마이징
5. 💾 결과 다운로드

---

**도움이 필요하신가요?**
- 이슈 생성: GitHub Issues
- 문서 확인: [README.md](./README.md)
- 로그 확인: `make logs`

