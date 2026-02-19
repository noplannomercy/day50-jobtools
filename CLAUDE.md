# JobTools - CLAUDE.md

## 프로젝트 개요
취업 준비에 필요한 10가지 도구 모음 웹 앱. 백엔드 없음 — 모든 데이터는 localStorage.

## 기술 스택
- Next.js 16.1.6 (App Router) + TypeScript + React 19
- Tailwind CSS v4 + shadcn/ui + lucide-react 0.574
- next-themes 0.4 (다크모드, light/dark/system 3가지)
- Noto Sans KR (Google Fonts, next/font/google)
- Canvas API (증명사진, 도장)
- localStorage (계산 이력, 설정)

## 빌드 명령어
```bash
npm run dev      # 개발 서버 (localhost:3000)
npm run build    # 프로덕션 빌드 (완료 기준 검증용)
npm run lint     # ESLint 검사
```

## Tailwind CSS v4 주의사항
- `tailwind.config.ts` 없음 — CSS 기반 설정 (`app/globals.css`)
- 다크모드: `@custom-variant dark (&:where(.dark, .dark *))` in globals.css
- 테마 확장: `@theme inline { }` in globals.css

## 파일 소유권 규칙
각 팀원은 자신이 담당하는 파일만 수정한다. 담당 외 파일은 **읽기 전용**.
소유권 매핑은 `docs/IMPLEMENTATION.md` Wave별 팀 구성표 참조.

## 디렉토리 구조 (핵심)
```
app/
  globals.css         # Tailwind v4 설정 + CSS 변수 (다크모드 포함)
  layout.tsx          # ThemeProvider(system) + Noto Sans KR + Header
  page.tsx            # 메인 대시보드 (도구 카드 3열 그리드 + 최근 사용)
  settings/page.tsx   # 테마 선택(light/dark/system) · 이력 초기화
  tools/[slug]/page.tsx  # 도구별 페이지 (10개, 정적 폴더)
components/layout/    # Header, ToolLayout (공통 래퍼)
components/ui/        # shadcn/ui 컴포넌트 (수정 금지)
lib/constants.ts      # 도구 메타데이터 배열 (단일 진실 소스)
lib/storage/          # localStorage CRUD (history, settings, index facade)
lib/utils/            # 순수 계산 함수 (format.ts, share.ts, 도구별 .ts)
types/index.ts        # CalculationHistory, Settings, ToolInfo
```

## 코딩 컨벤션
- **path alias**: `@/` → 프로젝트 루트 (`tsconfig.json` paths)
- **컴포넌트**: PascalCase 파일명, named export
- **유틸 함수**: camelCase, 순수 함수로 작성 (부수효과 없음)
- **localStorage 접근**: 반드시 `lib/storage/` 모듈을 통해서만 사용
- **도구 메타데이터**: `lib/constants.ts`의 `TOOLS` 배열만 수정, 하드코딩 금지
- **계산 이력 저장**: 모든 도구 페이지는 계산 완료 시 `addHistory()` 호출
- **최근 도구 업데이트**: 도구 페이지 진입 시 `addRecentTool(toolId)` 호출
- **공유 버튼**: `lib/utils/share.ts`의 함수만 사용
- **2025년 기준**: 세율·보험료율·실업급여 상하한은 2025년 기준 적용

## 도구별 담당자 (Wave 기준)
| Wave | 도구 | 담당 |
|------|------|------|
| W2 | 글자수·어학점수 | developer-a |
| W2 | 연봉·연차 | developer-b |
| W2 | 증명사진 | ux-developer |
| W3 | 퇴직금·실업급여 | developer-a |
| W3 | 학점·문서서식 | developer-b |
| W3 | 도장생성기 | ux-developer |

## 참고 문서
- `docs/requirements.md` — 도구별 상세 요구사항
- `docs/IMPLEMENTATION.md` — Wave별 태스크 분해 및 파일 소유권
- `docs/ARCHITECTURE.md` — 컴포넌트 구조 및 데이터 흐름
