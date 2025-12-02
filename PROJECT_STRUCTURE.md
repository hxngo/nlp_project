# 📁 프로젝트 디렉토리 구조

> 이 문서는 HONG 프로젝트의 디렉토리 구조와 각 폴더의 용도를 설명합니다.

---

## 🎯 현재 활성 프로젝트

### `project2/` ⭐ (메인 프로젝트)
PDF 데이터 자동 추출 및 네트워크 그래프 시각화 시스템

```
project2/
├── backend/          # FastAPI 백엔드 서버
├── frontend/         # React 프론트엔드
├── docker-compose.yml
└── README.md
```

**용도**: 현재 개발 중인 메인 프로젝트

### `models/qwen2.5-vl/` 🤖
AI 모델 관련 파일들

```
models/qwen2.5-vl/
├── pdf_eval.py                      # PDF 추출 메인 스크립트
├── mome_multi_dataset_training.py   # 파인튜닝 스크립트
├── Qwen2.5-Omni/                   # 베이스 모델 (14GB, .gitignore)
├── mome_multi_dataset_model/       # 파인튜닝 모델 (.gitignore)
└── outputs/                        # 결과 파일 (.gitignore)
```

**용도**: AI 모델 학습 및 추론

---

## 📚 문서 파일들

### 프로젝트 문서
- `README.md` - 프로젝트 개요 (발표용)
- `COMPREHENSIVE_PROJECT_GUIDE.md` - 원본 상세 가이드
- `발표자료용_프로젝트_가이드.md` - 발표 자료
- `study.md` - 팀원용 쉬운 설명서
- `PROJECT_STRUCTURE.md` - 이 파일!

### 개발 문서
- `UI_DEVELOPMENT_PROMPT.md` - UI 개발 가이드
- `STITCH_PROMPT.md` - 프롬프트 설정
- `PDF_추출_기준_설명.md` - PDF 추출 로직 설명
- `네트워크_그래프_노드_생성_기준.md` - 그래프 생성 규칙

### 분석 및 연구
- `Qwen2.5-Omni_강점_분석.md`
- `모델_비교_및_업그레이드_가이드.md`
- `파인튜닝_데이터셋_비교_및_추천.md`
- `관련_연구_UI_분석.md`
- `최신_연구_정리.md`

### 테스트 및 결과
- `projec_최종_테스트_결과.md`
- `테스트_실행_가이드.md`
- `문제_해결_보고서.md`

---

## 🚫 .gitignore에 추가된 폴더들

### 사용하지 않는 이전 프로젝트
```
appjsonify/              # 이전 프로젝트 버전
hongoringgo/             # 다른 프로젝트 (언어 학습)
paper_table_extractor/   # 초기 버전
test_projec/            # 테스트 결과
```

**이유**: 현재 사용하지 않으며, Git 히스토리 정리 필요

### 대용량 파일들
```
datasets/               # 5GB+ 데이터셋
models/*/Qwen*/        # 14GB+ AI 모델
node_modules/          # Node.js 의존성
```

**이유**: 대용량 파일은 Git LFS나 별도 스토리지 사용 권장

### 임시 및 생성 파일
```
outputs/               # 추출 결과
__pycache__/          # Python 캐시
*.log                 # 로그 파일
*.pdf                 # 테스트 PDF
```

**이유**: 자동 생성되거나 임시 파일

---

## 📋 디렉토리 사용 가이드

### 새 파일 추가 시

**문서 파일 (*.md)**
```bash
# 루트 디렉토리에 추가
/raid/home/.../hong/새문서.md
```

**코드 파일**
```bash
# project2 내부에 추가
/raid/home/.../hong/project2/backend/...
/raid/home/.../hong/project2/frontend/...
```

**모델 관련**
```bash
# models 디렉토리에 추가
/raid/home/.../hong/models/qwen2.5-vl/...
```

### 대용량 파일 관리

**데이터셋이 필요한 경우:**
```bash
# 다운로드 스크립트만 Git에 포함
datasets/download_datasets.py

# 실제 데이터는 로컬에만 저장
datasets/chart_data/  # (.gitignore에 포함됨)
```

**모델 파일이 필요한 경우:**
```bash
# 다운로드 방법을 문서화
models/qwen2.5-vl/README.md

# 실제 모델은 로컬에만 저장
models/qwen2.5-vl/Qwen2.5-Omni/  # (.gitignore에 포함됨)
```

---

## 🔄 Git 작업 플로우

### 1. 현재 상태 확인
```bash
git status
```

### 2. 파일 추가
```bash
# 특정 파일
git add 파일명.md

# 전체 문서 파일
git add *.md

# project2 폴더
git add project2/
```

### 3. 커밋
```bash
git commit -m "feat: 기능 추가"
git commit -m "docs: 문서 업데이트"
git commit -m "chore: .gitignore 업데이트"
```

### 4. 푸시
```bash
git push origin main
```

---

## ⚠️ 주의사항

### 절대 Git에 올리지 말아야 할 것

1. **대용량 파일** (100MB 이상)
   - 모델 파일 (*.safetensors, *.pt)
   - 데이터셋 폴더
   - 동영상, 대용량 이미지

2. **민감 정보**
   - API 키 (.env 파일)
   - 비밀번호
   - 개인정보

3. **자동 생성 파일**
   - 로그 파일
   - 캐시 파일
   - 빌드 결과물

### 권장 사항

1. **커밋 전 확인**
   ```bash
   git status
   git diff
   ```

2. **의미 있는 커밋 메시지**
   ```
   ✅ "feat: PDF 추출 정확도 개선"
   ✅ "fix: 다크모드 버그 수정"
   ✅ "docs: README 업데이트"
   
   ❌ "수정"
   ❌ "작업중"
   ❌ "aaa"
   ```

3. **정기적인 푸시**
   - 하루 작업 끝에 푸시
   - 중요한 기능 완성 시 푸시

---

## 📞 도움이 필요하면?

**Git 관련 문제:**
```bash
# 변경사항 취소
git restore 파일명

# 마지막 커밋 취소 (변경사항 유지)
git reset --soft HEAD~1

# 강제로 원격과 동기화 (주의!)
git fetch origin
git reset --hard origin/main
```

**디렉토리 구조 관련:**
- `PROJECT_STRUCTURE.md` 참고 (이 파일)
- 팀 채팅방에 질문

---

**작성일**: 2024년 12월 1일  
**마지막 업데이트**: 2024년 12월 1일

**이 문서는 프로젝트 구조 이해를 돕기 위해 작성되었습니다.**

