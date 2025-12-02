# ⚡ 빠른 시작 가이드

> 5분 안에 프로젝트 실행하기 (모델 다운로드 제외)

---

## 🎯 전제 조건

✅ Python 3.10  
✅ Node.js 18+  
✅ Docker & Docker Compose  
✅ NVIDIA GPU (선택, CPU도 가능)

---

## 🚀 3단계로 시작하기

### 1️⃣ 프로젝트 클론

```bash
git clone https://github.com/your-username/hong.git
cd hong
```

### 2️⃣ 모델 다운로드 (⏰ 30분~1시간)

```bash
cd models/qwen2.5-vl
python3 download_qwen2.5_omni.py
```

**파인튜닝 모델은 팀장에게 요청하세요!**

### 3️⃣ 실행

```bash
cd ../../project2

# 환경 변수 설정
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# .env 파일에서 모델 경로 수정 (절대 경로로!)
nano backend/.env

# Docker로 모든 서비스 시작
docker-compose up -d

# 로그 확인
docker-compose logs -f
```

### 4️⃣ 접속

- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

---

## 📝 환경 변수 설정 (중요!)

### backend/.env

```bash
# 이 경로들을 실제 경로로 수정하세요!
MODEL_BASE_PATH=/실제경로/hong/models/qwen2.5-vl/Qwen2.5-Omni
MODEL_ADAPTER_PATH=/실제경로/hong/models/qwen2.5-vl/mome_multi_dataset_model
```

**현재 경로 확인:**
```bash
pwd
# 출력: /raid/home/username/workspace/projects/hong

# 위 출력을 사용하여 .env에 입력:
# MODEL_BASE_PATH=/raid/home/username/workspace/projects/hong/models/qwen2.5-vl/Qwen2.5-Omni
```

---

## 🐛 문제 해결

### GPU 메모리 부족
```bash
# 다른 Python 프로세스 종료
pkill -f python

# GPU 확인
nvidia-smi
```

### 포트 충돌
```bash
# 서비스 재시작
docker-compose down
docker-compose up -d
```

### 모델을 찾을 수 없음
```bash
# 모델 파일 확인
ls -la models/qwen2.5-vl/Qwen2.5-Omni/

# .env 경로 확인 (절대 경로 사용!)
cat project2/backend/.env
```

---

## 📚 상세 가이드

더 자세한 내용은 다음 문서를 참고하세요:

- **SETUP_GUIDE.md** - 완전한 설치 가이드
- **study.md** - 프로젝트 이해하기
- **PROJECT_STRUCTURE.md** - 프로젝트 구조
- **README.md** - 프로젝트 개요

---

## ✅ 체크리스트

시작 전 확인:

- [ ] Python 3.10 설치됨
- [ ] Docker 실행 중
- [ ] 프로젝트 클론 완료
- [ ] 모델 다운로드 완료
- [ ] .env 파일 수정 완료 (경로!)
- [ ] docker-compose up 실행
- [ ] http://localhost:3000 접속 가능

**모두 체크했다면 준비 완료! 🎉**

---

**작성일**: 2024년 12월 1일  
**예상 소요 시간**: 5분 (모델 다운로드 제외)

