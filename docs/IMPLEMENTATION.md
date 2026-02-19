# IMPLEMENTATION.md - JobTools 구현 계획

## 기술 스택
- Next.js 16 + TypeScript (App Router)
- Tailwind CSS + shadcn/ui
- localStorage (계산 이력/설정 저장)
- lucide-react (아이콘)
- Canvas API (증명사진, 도장)

## 전체 디렉토리 구조

```
day50-jobtools/
├── app/
│   ├── layout.tsx                       # 루트 레이아웃 (architect)
│   ├── page.tsx                         # 메인 대시보드 (ux-designer)
│   ├── settings/
│   │   └── page.tsx                     # 설정 페이지 (ux-designer)
│   └── tools/
│       ├── char-counter/page.tsx        # 글자수 세기 (developer-a, W2)
│       ├── score-converter/page.tsx     # 어학점수 변환 (developer-a, W2)
│       ├── photo-resizer/page.tsx       # 증명사진 (ux-developer, W2)
│       ├── salary-calculator/page.tsx   # 연봉계산기 (developer-b, W2)
│       ├── annual-leave/page.tsx        # 연차계산기 (developer-b, W2)
│       ├── severance-pay/page.tsx       # 퇴직금 (developer-a, W3)
│       ├── unemployment/page.tsx        # 실업급여 (developer-a, W3)
│       ├── gpa-calculator/page.tsx      # 학점계산기 (developer-b, W3)
│       ├── stamp-maker/page.tsx         # 도장생성기 (ux-developer, W3)
│       └── templates/page.tsx          # 문서서식 (developer-b, W3)
├── components/
│   ├── layout/
│   │   ├── Header.tsx                   # 앱 헤더 (ux-designer)
│   │   └── ToolLayout.tsx               # 도구 공통 래퍼 (ux-designer)
│   └── ui/                              # shadcn/ui 컴포넌트 (ux-designer)
├── lib/
│   ├── constants.ts                     # 도구 메타데이터 10개 (architect)
│   ├── storage/
│   │   ├── index.ts                     # storage facade (developer)
│   │   ├── history.ts                   # 계산 이력 CRUD (developer)
│   │   └── settings.ts                  # 테마/최근도구 저장 (developer)
│   └── utils/
│       ├── format.ts                    # 숫자/날짜 포매팅 (developer)
│       ├── share.ts                     # 클립보드/카카오 공유 (developer)
│       ├── char.ts                      # 글자수 계산 (developer-a, W2)
│       ├── score.ts                     # 어학점수 환산표 (developer-a, W2)
│       ├── salary.ts                    # 연봉/세금 계산 (developer-b, W2)
│       ├── leave.ts                     # 연차 계산 (developer-b, W2)
│       ├── photo.ts                     # 이미지 리사이즈/크롭 (ux-developer, W2)
│       ├── severance.ts                 # 퇴직금 계산 (developer-a, W3)
│       ├── unemployment.ts              # 실업급여 계산 (developer-a, W3)
│       ├── gpa.ts                       # 학점 계산 (developer-b, W3)
│       ├── stamp.ts                     # Canvas 도장 렌더링 (ux-developer, W3)
│       └── templates.ts                 # 서식 메타데이터 (developer-b, W3)
├── types/
│   └── index.ts                         # 전역 타입 정의 (architect)
├── public/templates/                    # DOCX/PDF 기본 템플릿 (developer-b, W3)
├── next.config.ts                       # (architect)
├── tailwind.config.ts                   # (architect)
├── tsconfig.json                        # (architect)
└── components.json                      # shadcn/ui 설정 (architect)
```

---

## Wave 1: 공통 기반 (세션 2)

### 팀 구성
| 팀원 | 파일 소유권 |
|------|------------|
| architect | app/layout.tsx, types/, lib/constants.ts, next.config.ts, tailwind.config.ts, tsconfig.json, components.json |
| developer | lib/storage/, lib/utils/format.ts, lib/utils/share.ts |
| ux-designer | components/layout/, components/ui/, app/page.tsx, app/settings/ |
| documenter (Sonnet) | CLAUDE.md, docs/*.md (문서만) |

### 의존성
없음 (Wave 1이 모든 후속 Wave의 기반)

### 태스크 분해

**architect (5개)**
1. Next.js 16 + TypeScript 프로젝트 초기화 (`npx create-next-app@latest`), 패키지 설치 (shadcn/ui, lucide-react, tailwindcss)
2. next.config.ts, tsconfig.json, tailwind.config.ts 설정 (App Router, path alias @/)
3. shadcn/ui 초기화 (components.json, CSS 변수, 다크모드 설정)
4. `types/index.ts` — CalculationHistory, Settings, ToolInfo 인터페이스 정의
5. `lib/constants.ts` — 10개 도구 메타데이터 배열 (id, name, path, icon, description, color)

**developer (5개)**
1. `lib/storage/settings.ts` — Settings 저장/불러오기 (theme, recentTools 업데이트)
2. `lib/storage/history.ts` — CalculationHistory CRUD (add, getByTool, deleteById, clearAll, clearByTool)
3. `lib/storage/index.ts` — storage 모듈 facade export
4. `lib/utils/format.ts` — 원화 포매팅, 퍼센트, 날짜(YYYY-MM-DD), 일수 계산 헬퍼
5. `lib/utils/share.ts` — 클립보드 복사, URL 공유, 카카오톡 공유 (window.Kakao 없으면 URL fallback)

**ux-designer (6개)**
1. shadcn/ui 컴포넌트 add: card, button, input, badge, tabs, dialog, switch, select, separator, tooltip
2. `components/layout/Header.tsx` — 앱 헤더 (로고, 홈 링크, 다크모드 토글 버튼)
3. `components/layout/ToolLayout.tsx` — 도구 공통 래퍼 (breadcrumb, 이력 사이드패널, 복사/공유 버튼 슬롯)
4. `app/layout.tsx` — ThemeProvider 적용, 폰트, 메타데이터, Header 포함
5. `app/page.tsx` — 메인 대시보드 (10개 도구 카드 그리드 3열, 최근 사용 섹션)
6. `app/settings/page.tsx` — 다크모드 토글, 도구별 이력 초기화, 전체 초기화 버튼

**documenter (3개)**
1. 팀원 작업 완료 시 docs/ARCHITECTURE.md에 실제 구현된 구조 반영
2. CLAUDE.md에 설치된 패키지, 파일 경로 업데이트
3. Wave 1 완료 시 docs/IMPLEMENTATION.md에 실제 진행 상태 반영

### Wave 1 구현 현황

- ✅ T1: 프로젝트 초기화 (Next.js 16.1.6, React 19, TypeScript)
- ✅ T2: 설정 파일 구성 (next.config.ts, tsconfig.json — tailwind.config.ts 없음, Tailwind v4는 CSS 기반 설정)
- ✅ T3: shadcn/ui 초기화 (components.json, app/globals.css — CSS 변수, @custom-variant dark)
- ✅ T4: types/index.ts — CalculationHistory, Settings, ToolInfo 계획과 동일
- ✅ T5: lib/constants.ts — 10개 도구 메타데이터 (color 필드는 계획의 Tailwind 클래스 대신 hex 색상 코드)
- ✅ T6: lib/storage/settings.ts — getSettings, saveSettings + addRecentTool (계획에 없던 함수 추가)
- ✅ T7: lib/storage/history.ts — CRUD 구현, MAX_ENTRIES=50, deleteHistoryById(id, toolId) 시그니처
- ✅ T8: lib/storage/index.ts — facade re-export
- ✅ T9: lib/utils/format.ts — formatKRW, formatPercent, formatDate, formatDateKR, getDaysBetween, getYearsMonthsDays (계획보다 2개 함수 추가)
- ✅ T10: lib/utils/share.ts — copyToClipboard, shareUrl(Web Share API), shareKakao
- ✅ T11: shadcn/ui 컴포넌트 추가 (card, button, input, badge, tabs, dialog, switch, select, separator, tooltip)
- ✅ T12: components/layout/Header.tsx — mounted 패턴으로 hydration 처리, next-themes 직접 사용
- ✅ T13: components/layout/ToolLayout.tsx — breadcrumb, 이력 슬라이드 패널, 복사/공유 버튼 (카카오 버튼 미포함)
- ✅ T14: app/layout.tsx — ThemeProvider(defaultTheme="system", enableSystem), Noto Sans KR 폰트
- ✅ T15: app/page.tsx — 도구 카드 3열 그리드 + 최근 사용 섹션(최대 5개)
- ✅ T16: app/settings/page.tsx — 테마 Select(light/dark/system), 도구별·전체 이력 초기화
- ✅ T17: docs/ARCHITECTURE.md 실제 구현 반영 (documenter)
- ✅ T18: CLAUDE.md 업데이트 (documenter)
- ✅ T19: docs/IMPLEMENTATION.md Wave 1 현황 반영 (documenter)

**계획 대비 주요 차이점:**
- Tailwind CSS v4 설치 (계획: v3) — tailwind.config.ts 없음, globals.css 기반 설정
- ToolInfo.color: Tailwind 클래스 대신 hex 색상 코드 (#3B82F6 등)
- settings.ts에 addRecentTool() 추가 (계획에 없음)
- format.ts에 formatDateKR(), getYearsMonthsDays() 추가 (계획에 없음)
- Header: next-themes가 localStorage 직접 관리, saveSettings 미호출
- settings 페이지: 다크모드 토글(on/off) 대신 3가지 테마 Select
- ThemeProvider: defaultTheme="system" + enableSystem 적용

---

## Wave 2: 도구 1-5 (세션 3)

### 팀 구성
| 팀원 | 파일 소유권 |
|------|------------|
| developer-a | app/tools/char-counter/, app/tools/score-converter/, lib/utils/char.ts, lib/utils/score.ts |
| developer-b | app/tools/salary-calculator/, app/tools/annual-leave/, lib/utils/salary.ts, lib/utils/leave.ts |
| ux-developer | app/tools/photo-resizer/, lib/utils/photo.ts |
| da | 읽기 전용 (코드 수정 금지) |
| documenter (Sonnet) | CLAUDE.md, docs/*.md (문서만) |

### 의존성
Wave 1 완료 필수: types/, lib/storage/, lib/utils/format.ts, lib/utils/share.ts, components/layout/

### 태스크 분해

**developer-a (6개)**
1. `lib/utils/char.ts` — 글자수(공백포함/제외), 바이트수, 단어수, 문단수 계산 함수
2. `app/tools/char-counter/page.tsx` — 실시간 textarea 카운트, 제한값 설정(500/1000/custom), 초과 시 빨간 경고
3. `lib/utils/score.ts` — TOEIC↔TOEFL↔IELTS↔TEPS 환산표(객체), 등급(상/중/하) 판정, 기업 커트라인 데이터
4. `app/tools/score-converter/page.tsx` — 점수 입력 → 4개 시험 환산값 표시, 등급 badge, 기업 커트라인 비교 테이블
5. 두 도구에 CalculationHistory 저장/조회/삭제 연동 (lib/storage/history 사용)
6. 두 도구에 결과 복사/공유 버튼 연동 (lib/utils/share 사용)

**developer-b (6개)**
1. `lib/utils/salary.ts` — 국민연금(4.5%), 건강보험(3.545%), 장기요양(0.4591%), 고용보험(0.9%), 소득세(간이세액표), 지방소득세(소득세×10%) 계산 — 2025년 기준
2. `app/tools/salary-calculator/page.tsx` — 연봉 입력, 부양가족 수, 세전/세후/실수령액, 4대보험 항목별 금액, 연봉 구간 비교 표
3. `lib/utils/leave.ts` — 입사일→법정 연차 계산(1년 미만: 월 1일 최대 11일, 1년 이상: 15+2년마다1 최대 25일), 연차수당 계산
4. `app/tools/annual-leave/page.tsx` — 입사일 입력, 총 근속연수(년/월/일), 법정연차, 사용연차 입력, 잔여연차, 수당 계산
5. 두 도구에 CalculationHistory 연동
6. 두 도구에 결과 복사/공유 버튼 연동

**ux-developer (5개)**
1. `lib/utils/photo.ts` — Canvas 이미지 리사이즈, 크롭(x,y,w,h), DPI 메타데이터 헬퍼, Blob→다운로드 링크 생성
2. `app/tools/photo-resizer/page.tsx` — 기본 구조: 드래그앤드롭/파일 업로드, 프리셋(여권/이력서/비자) + 커스텀 크기 입력, DPI 선택
3. 이미지 미리보기 위에 크롭 영역 마우스 드래그 인터랙션 (CSS overlay + mousedown/move/up)
4. Canvas 렌더링 파이프라인: 원본→크롭→목표 크기 리사이즈→JPG/PNG 변환
5. 다운로드 버튼 (JPG/PNG 선택) 연동

**da (5개)**
1. developer-a `char-counter` 완료 후 코드 리뷰 → 이슈 있으면 developer-a에게 SendMessage
2. developer-a `score-converter` 완료 후 코드 리뷰 (환산표 정확성, 타입 안전성) → SendMessage
3. developer-b `salary-calculator` 완료 후 코드 리뷰 (2025년 세율 적용, 계산식 검증) → SendMessage
4. developer-b `annual-leave` 완료 후 코드 리뷰 (근로기준법 조건 분기 정확성) → SendMessage
5. ux-developer `photo-resizer` 완료 후 코드 리뷰 (Canvas API, 파일 다운로드 동작) → SendMessage

**documenter (3개)**
1. 도구 1-5 완료 시 docs/ARCHITECTURE.md에 도구별 라우팅/컴포넌트 반영
2. docs/IMPLEMENTATION.md 계획 대비 실제 차이 반영
3. CLAUDE.md 업데이트 (새로 추가된 유틸/경로)

---

## Wave 3: 도구 6-10 (세션 4)

### 팀 구성
| 팀원 | 파일 소유권 |
|------|------------|
| developer-a | app/tools/severance-pay/, app/tools/unemployment/, lib/utils/severance.ts, lib/utils/unemployment.ts |
| developer-b | app/tools/gpa-calculator/, app/tools/templates/, lib/utils/gpa.ts, lib/utils/templates.ts, public/templates/ |
| ux-developer | app/tools/stamp-maker/, lib/utils/stamp.ts |
| da | 읽기 전용 (코드 수정 금지) |
| documenter (Sonnet) | CLAUDE.md, docs/*.md (문서만) |

### 의존성
Wave 1 + Wave 2 완료 필수 (단, Wave 2 도구 파일은 수정 금지)

### 태스크 분해

**developer-a (6개)**
1. `lib/utils/severance.ts` — 퇴직금 = (3개월 평균임금/3)×(재직일수/365), 퇴직소득세 계산 (퇴직소득공제, 과세표준, 세율 적용)
2. `app/tools/severance-pay/page.tsx` — 입퇴사일, 3개월 평균임금, 퇴직금 총액, 퇴직소득세, 실수령액, 중간정산 이력 입력/관리
3. `lib/utils/unemployment.ts` — 일일급여=3개월평균60%, 상한(8만원)/하한(최저시급×80%×8h) 적용, 나이+가입기간→수급기간 테이블, 자격 판정 로직 — 2025년 기준
4. `app/tools/unemployment/page.tsx` — 나이/가입기간/퇴직사유(자발/비자발/권고사직)/평균임금 입력, 수급자격 판정, 일일급여, 수급기간, 총수급액
5. 두 도구에 CalculationHistory 연동
6. 두 도구에 결과 복사/공유 버튼 연동

**developer-b (6개)**
1. `lib/utils/gpa.ts` — 4.5/4.3 만점 성적→학점 변환표, 과목별 가중평균, 전공/교양 분리, 목표학점 달성 시뮬레이션(필요 평점 역산)
2. `app/tools/gpa-calculator/page.tsx` — 과목명/학점(3/2/1)/성적(A+~F) 입력 행 추가/삭제, 전공/교양 탭, 평균 평점, 목표 시뮬레이션, 학기별 관리
3. `lib/utils/templates.ts` — 서식 메타데이터 배열 (id, title, category, description, fileName, fileType)
4. `app/tools/templates/page.tsx` — 카테고리 필터(이력서/자기소개서/경력기술서), 카드 목록, 미리보기 dialog, 즐겨찾기(localStorage), 다운로드 링크
5. `public/templates/` — 기본 이력서(resume.docx), 자기소개서(cover-letter.docx), 경력기술서(career.docx) 플레이스홀더 파일 배치
6. 학점계산기 CalculationHistory 연동, 즐겨찾기 localStorage 연동

**ux-developer (5개)**
1. `lib/utils/stamp.ts` — Canvas 도장 렌더링: 원형/사각형/타원 테두리 그리기, 텍스트 배치(세로/가로), 폰트/색상 적용
2. `app/tools/stamp-maker/page.tsx` — 이름 입력(1-4자 한글), 모양 선택(원형/사각형/타원), 색상(빨강/파랑/검정), 폰트(3-4종) 선택 UI
3. Canvas 실시간 미리보기: 옵션 변경 시 즉시 re-render
4. 테두리 굵기 슬라이더 연동 (1px~10px)
5. PNG 다운로드 버튼 (canvas.toDataURL('image/png'), 투명 배경 보장)

**da (5개)**
1. developer-a `severance-pay` 완료 후 코드 리뷰 (퇴직소득세 계산식, 중간정산 로직) → SendMessage
2. developer-a `unemployment` 완료 후 코드 리뷰 (2025년 상한/하한, 수급기간 테이블 정확성) → SendMessage
3. developer-b `gpa-calculator` 완료 후 코드 리뷰 (4.5/4.3 계산, 역산 시뮬레이션) → SendMessage
4. developer-b `templates` 완료 후 코드 리뷰 (즐겨찾기 localStorage, 다운로드 링크) → SendMessage
5. ux-developer `stamp-maker` 완료 후 코드 리뷰 (Canvas 렌더링, 투명 PNG 다운로드) → SendMessage

**documenter (3개)**
1. 도구 6-10 완료 시 docs/ARCHITECTURE.md에 도구별 라우팅/컴포넌트 반영
2. docs/IMPLEMENTATION.md 최종 상태 반영
3. CLAUDE.md 최종 업데이트

---

## 검증 기준

| Wave | 검증 방법 |
|------|----------|
| Wave 1 완료 | `npm run build` 성공 + 대시보드/설정 페이지 렌더링 확인 |
| Wave 2 완료 | `npm run build` 성공 + 도구 1-5 라우팅/기능 동작 확인 |
| Wave 3 완료 | `npm run build` 성공 + 도구 6-10 라우팅/기능 동작 확인 |
| Phase D QA | Playwright로 도구별 핵심 케이스 30-50개 (도구당 3-5개) |
