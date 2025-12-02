# UI Flow (Draft)

## 1. Landing / Upload
- PDF 드래그&드롭 + 옵션 폼
- 업로드 시 Job 생성 → Job ID 표시

## 2. Job Status Dashboard
- Job별 카드 (상태, 진행률, 페이지 수)
- 실시간 폴링 또는 WebSocket
- “결과 보기” 버튼 → Result Workspace

## 3. Result Workspace
### 좌측 사이드바
1. 페이지 리스트 (썸네일/미리보기)
2. 그래프/배너 전환 탭

### 메인 캔버스
- **Graph 탭**: 네트워크 그래프 시각화, 노드 필터/검색
- **Banner 탭**: 자동 생성된 카피/스타일 미리보기 + 편집 폼

### 우측 패널
- 추출 텍스트/표 원본 비교
- 다운로드/내보내기 버튼 (JSON, PNG, HTML)

## 4. Settings & History
- Job 히스토리, 설정 저장, API 토큰 관리

## 5. UX 고려사항
- 긴 추출 시간 대비 로딩/재시도 UX
- 차트 이미지/텍스트 동시 표시
- 배너 스타일 프리셋 및 사용자 커스텀 컬러 지원

