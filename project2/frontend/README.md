# Frontend Plan

## Stack
- React + Vite
- TypeScript
- UI 라이브러리: Chakra UI or Tailwind
- 상태 관리: React Query (API 폴링/캐싱)

## Pages / Routes
1. `/` – 업로드 & Job 리스트
2. `/jobs/:id` – Job 상태 및 결과 워크스페이스
3. `/settings` – API 토큰/기본 옵션

## 주요 컴포넌트
- `UploadPanel`
- `JobCard` / `JobStatusBoard`
- `ResultWorkspace`
  - `PageList`
  - `GraphViewer` (Cytoscape.js)
  - `BannerEditor`
  - `ExportPanel`

## API 연동
- `api/jobs.ts` – 업로드/상태
- `api/results.ts` – 페이지 JSON, 그래프, 배너

## TODO
- [ ] Vite + React + TS 초기 세팅
- [ ] Chakra/Tailwind 테마 정의
- [ ] 업로드/Job 상태 화면 프로토타입
- [ ] Result Workspace 레이아웃 구현

