# 🖥️ 공유 서버 환경 설정 가이드

> 같은 서버를 사용하는 팀원을 위한 빠른 설정 가이드

---

## 🎯 개요

우리 팀은 같은 서버(`/raid/home`)를 사용하므로, **모델을 공유**할 수 있습니다!  
각자 모델을 다운로드할 필요 없이 공유 디렉토리를 참조하면 됩니다.

---

## 📁 공유 모델 경로

### 팀장이 설정한 모델 경로

```bash
# 기본 Qwen2.5-Omni 모델
/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni

# 파인튜닝 모델 (팀장이 학습시킨 모델)
/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/mome_multi_dataset_model
```

또는 **공유 경로**로 이동:

```bash
# 옵션 1: 공유 모델 디렉토리로 복사 (권장)
/raid/home/a202021038/workspace/projects/models/qwen2.5-omni/
/raid/home/a202021038/workspace/projects/models/finetuned-model/
```

---

## 🚀 팀원 설정 방법

### 1️⃣ 프로젝트만 클론

```bash
cd /raid/home/당신의사용자명/workspace/projects/
git clone https://github.com/your-username/hong.git
cd hong/project2
```

### 2️⃣ 환경 변수 설정

```bash
# Backend 환경 변수 복사
cp backend/.env.example backend/.env

# .env 파일 수정
nano backend/.env
```

**backend/.env 내용:**

```bash
# ===================================
# 공유 모델 경로 (팀장이 설정한 경로)
# ===================================
MODEL_BASE_PATH=/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni
MODEL_ADAPTER_PATH=/raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/mome_multi_dataset_model

# 또는 공유 디렉토리 사용
# MODEL_BASE_PATH=/raid/home/a202021038/workspace/projects/models/qwen2.5-omni
# MODEL_ADAPTER_PATH=/raid/home/a202021038/workspace/projects/models/finetuned-model

# 기타 설정은 기본값 사용
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/pdf_extraction
REDIS_URL=redis://localhost:6379/0
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=pdf-extraction
MINIO_SECURE=false
```

### 3️⃣ Frontend 환경 변수

```bash
cp frontend/.env.example frontend/.env.local

# .env.local 내용 (기본값 사용)
nano frontend/.env.local
```

**frontend/.env.local 내용:**

```bash
VITE_API_URL=http://localhost:8000/api
```

### 4️⃣ Docker 실행

```bash
# 프로젝트 루트에서
cd /raid/home/당신의사용자명/workspace/projects/hong/project2

# Docker Compose로 모든 서비스 시작
docker-compose up -d

# 로그 확인
docker-compose logs -f backend
```

---

## ✅ 모델 파일 접근 권한 확인

팀원이 모델 파일에 접근 가능한지 확인:

```bash
# 모델 디렉토리 읽기 권한 확인
ls -la /raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni/

# 파일이 보이면 OK!
# 권한 오류가 발생하면 팀장에게 요청하여 읽기 권한 추가
```

### 권한 설정 (팀장이 실행)

```bash
# 팀원들이 읽을 수 있도록 권한 설정
chmod -R o+r /raid/home/a202021038/workspace/projects/hong/models/
chmod -R o+X /raid/home/a202021038/workspace/projects/hong/models/
```

---

## 📊 팀원별 포트 설정

같은 서버에서 여러 명이 작업하려면 **포트를 다르게** 설정해야 합니다:

### backend/.env 수정

```bash
# 팀원 A
PORT=8000

# 팀원 B
PORT=8001

# 팀원 C
PORT=8002
```

### docker-compose.yml 수정

```yaml
# project2/docker-compose.yml
services:
  backend:
    ports:
      - "8000:8000"  # 팀원마다 다른 포트로 변경
      
  frontend:
    ports:
      - "3000:3000"  # 팀원마다 다른 포트로 변경
```

### frontend/.env.local 수정

```bash
# 자신의 Backend 포트에 맞춰 수정
VITE_API_URL=http://localhost:8000/api  # 자신의 포트
```

---

## 🎯 장점

✅ **모델 다운로드 불필요** - 30분~1시간 절약  
✅ **디스크 공간 절약** - 모델당 14GB 절약  
✅ **빠른 시작** - 5분 안에 실행 가능  
✅ **일관성** - 모두 같은 모델 사용  

---

## ⚠️ 주의사항

### 1. GPU 충돌 방지

같은 GPU를 동시에 사용하면 메모리 부족 발생:

```bash
# backend/.env에서 다른 GPU 사용
# 팀원 A
CUDA_VISIBLE_DEVICES=0

# 팀원 B
CUDA_VISIBLE_DEVICES=1

# 팀원 C
CUDA_VISIBLE_DEVICES=2

# 사용 가능한 GPU 확인
nvidia-smi
```

### 2. 포트 충돌 방지

각자 다른 포트 사용 (위 참조)

### 3. 데이터베이스 분리

각자 다른 데이터베이스 사용:

```bash
# backend/.env
# 팀원 A
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/pdf_extraction_a

# 팀원 B
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/pdf_extraction_b
```

---

## 📋 빠른 체크리스트

**팀장 (모델 공유 준비):**
- [ ] 모델을 공유 디렉토리에 배치
- [ ] 읽기 권한 설정 (`chmod`)
- [ ] 팀원들에게 경로 공유

**팀원 (프로젝트 시작):**
- [ ] 프로젝트 클론
- [ ] `.env` 파일에 공유 모델 경로 입력
- [ ] 자신의 포트 번호 설정
- [ ] 자신의 GPU 번호 설정
- [ ] `docker-compose up -d`
- [ ] 테스트 (localhost:자신의포트)

---

## 🚀 5분 빠른 시작 (팀원용)

```bash
# 1. 클론
cd /raid/home/당신의사용자명/workspace/projects/
git clone https://github.com/your-username/hong.git
cd hong/project2

# 2. 환경 변수 설정
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 3. .env 수정 (공유 모델 경로 + 자신의 포트)
nano backend/.env

# 4. 실행
docker-compose up -d

# 5. 확인
curl http://localhost:8000/health
```

**끝! 🎉**

---

## 📞 문제 해결

### "모델을 찾을 수 없습니다"
```bash
# 경로 확인
ls /raid/home/a202021038/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni/

# .env 파일 확인
cat backend/.env | grep MODEL
```

### "Permission denied"
```bash
# 팀장에게 요청하여 읽기 권한 추가
# 또는 모델을 자신의 홈 디렉토리로 복사
```

### "GPU 메모리 부족"
```bash
# 다른 GPU 사용
# backend/.env에서 CUDA_VISIBLE_DEVICES 변경
# 또는 다른 팀원 프로세스 종료 대기
```

### "포트가 이미 사용 중"
```bash
# 포트 확인
netstat -tuln | grep 8000

# 자신의 포트 번호 변경 (8001, 8002 등)
```

---

**작성일**: 2024년 12월 2일  
**대상**: 같은 서버를 사용하는 팀원  
**예상 소요 시간**: 5분

