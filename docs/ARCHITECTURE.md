# ARCHITECTURE.md - JobTools 아키텍처 설계

## 전체 구조 개요

JobTools는 Next.js 16 App Router 기반의 클라이언트 사이드 앱이다.
서버 컴포넌트는 레이아웃·라우팅에만 사용하고, 계산·상태관리는 전부 클라이언트 사이드에서 처리한다.

```
사용자 브라우저
  └── Next.js App Router
        ├── 서버 컴포넌트: app/layout.tsx, 각 page.tsx (초기 렌더)
        └── 클라이언트 컴포넌트: 계산 UI, Canvas, localStorage 접근
```

---

## 라우팅 구조

```mermaid
graph TD
    ROOT["/"] --> DASH[대시보드 page.tsx]
    ROOT --> SETTINGS["/settings"]
    ROOT --> TOOLS["/tools/*"]

    TOOLS --> T1[char-counter]
    TOOLS --> T2[score-converter]
    TOOLS --> T3[photo-resizer]
    TOOLS --> T4[salary-calculator]
    TOOLS --> T5[annual-leave]
    TOOLS --> T6[severance-pay]
    TOOLS --> T7[unemployment]
    TOOLS --> T8[gpa-calculator]
    TOOLS --> T9[stamp-maker]
    TOOLS --> T10[templates]
```

모든 도구 페이지는 `app/tools/[slug]/page.tsx` 패턴으로 독립된 폴더를 가진다.
동적 라우트(`[slug]`)는 사용하지 않고, 각 도구마다 정적 폴더를 생성한다 (빌드 최적화).

---

## 레이아웃 계층

```mermaid
graph TD
    A[app/layout.tsx] --> B[ThemeProvider]
    B --> C[Header]
    B --> D[children]
    D --> E[ToolLayout - 도구 페이지 공통 래퍼]
    E --> F[breadcrumb 영역]
    E --> G[메인 컨텐츠 슬롯]
    E --> H[이력 사이드패널]
    E --> I[복사·공유 버튼 슬롯]
```

- `app/layout.tsx`: 전역 폰트(Noto Sans KR), 메타데이터, ThemeProvider(`defaultTheme="system"` `enableSystem`), Header 적용
- `ToolLayout`: 각 도구 페이지가 import해서 사용하는 공통 래퍼. breadcrumb, 이력 패널, 액션 버튼 영역을 제공하고 내부 컨텐츠는 children으로 주입.

---

## 상태 관리

별도 전역 상태 라이브러리 없음. 다음 두 레이어로 관리한다.

```mermaid
graph LR
    COMPONENT[도구 컴포넌트] -->|읽기/쓰기| STORAGE[lib/storage/]
    STORAGE -->|직접 접근| LS[(localStorage)]

    STORAGE --> HISTORY[history.ts]
    STORAGE --> SETTINGS[settings.ts]
    STORAGE --> INDEX[index.ts - facade]

    HISTORY -->|key: jobtools_history_[toolId]| LS
    SETTINGS -->|key: jobtools_settings| LS
```

### localStorage 키 규칙
| 데이터 | 키 패턴 |
|--------|---------|
| 도구별 계산 이력 | `jobtools_history_{toolId}` |
| 앱 설정 (테마·최근도구) | `jobtools_settings` |

### 상태 흐름
1. 컴포넌트가 마운트되면 `lib/storage/`에서 이력·설정을 읽어 로컬 state로 초기화
2. 계산 완료 시 `addHistory(toolId, input, result)` 호출 → localStorage 쓰기 (최대 50개 보관)
3. 설정 변경 시 `saveSettings(partial)` 호출 → 병합 후 저장
4. 도구 방문 시 `addRecentTool(toolId)` 호출 → 최근 도구 목록 업데이트 (최대 5개)
5. 이력 패널은 `getHistoryByTool(toolId)` 결과를 렌더링

---

## 공통 컴포넌트 설계

### Header (`components/layout/Header.tsx`)
```
Header
  ├── 로고 + 텍스트 (홈 링크 /)
  └── 다크모드 토글 버튼 (Sun/Moon 아이콘)
```
- 다크모드 상태는 next-themes ThemeProvider에서 관리; next-themes가 자체적으로 localStorage persist 처리
- `mounted` 상태로 SSR hydration mismatch 방지 (마운트 전에는 Sun 아이콘 표시)

### ToolLayout (`components/layout/ToolLayout.tsx`)
```
ToolLayout
  ├── props: title, toolId, shareText?, children
  ├── breadcrumb: 홈 > 도구명
  ├── children (메인 계산 UI)
  └── 하단 액션바
        ├── 복사 버튼 → share.ts copyToClipboard(shareText)
        ├── 공유 버튼 → share.ts shareUrl() (Web Share API, fallback: URL 클립보드 복사)
        └── 이력 버튼 → 우측 슬라이드 패널 토글 (translate-x 방식)
```

---

## 유틸리티 레이어 설계

```mermaid
graph TD
    PAGE[도구 page.tsx] --> UTIL[lib/utils/{tool}.ts]
    PAGE --> STORAGE[lib/storage/]
    PAGE --> FORMAT[lib/utils/format.ts]
    PAGE --> SHARE[lib/utils/share.ts]

    UTIL -->|순수 계산 함수만| RESULT[계산 결과 반환]
    FORMAT -->|formatKRW / formatPercent / formatDate / formatDateKR / getDaysBetween / getYearsMonthsDays| DISPLAY[화면 출력]
    SHARE -->|copyToClipboard / shareKakao / shareUrl| ACTION[사용자 액션]
```

### 유틸 파일 책임 범위
| 파일 | 책임 | 외부 의존 |
|------|------|-----------|
| `format.ts` | 숫자·날짜 포매팅 (formatKRW, formatPercent, formatDate, formatDateKR, getDaysBetween, getYearsMonthsDays) | 없음 |
| `share.ts` | 클립보드·공유 (Web Share API 우선, fallback URL copy; Kakao SDK 있으면 카카오 공유) | window.Kakao (없으면 shareUrl fallback) |
| `char.ts` | 글자·바이트·단어 계산 | 없음 |
| `score.ts` | 어학점수 환산표 + 기업 커트라인 | 없음 |
| `salary.ts` | 4대보험·소득세 계산 | 없음 |
| `leave.ts` | 법정 연차 계산 | 없음 |
| `photo.ts` | Canvas 리사이즈·크롭 | Browser Canvas API |
| `severance.ts` | 퇴직금·퇴직소득세 | 없음 |
| `unemployment.ts` | 실업급여·수급기간 | 없음 |
| `gpa.ts` | 학점 가중평균·역산 | 없음 |
| `stamp.ts` | Canvas 도장 렌더링 | Browser Canvas API |
| `templates.ts` | 서식 메타데이터 배열 | 없음 |

모든 유틸 함수는 **순수 함수**로 작성한다 (입력→출력, 부수효과 없음).
Canvas 관련 함수는 예외적으로 DOM 참조를 받아 처리한다.

---

## 도구 메타데이터 (단일 진실 소스)

`lib/constants.ts`의 `TOOLS` 배열이 전체 앱의 도구 목록 단일 소스다.
대시보드, 사이드바, breadcrumb 모두 이 배열을 참조한다.

```typescript
// 구조 (타입: ToolInfo, 정의 위치: types/index.ts)
{
  id: string          // 'char-counter'
  name: string        // '글자수 세기'
  path: string        // '/tools/char-counter'
  icon: string        // lucide-react 아이콘 이름 (문자열, 컴포넌트 매핑은 page.tsx에서 처리)
  description: string // 카드 설명 한 줄
  color: string       // hex 색상 코드 (예: '#3B82F6') — 아이콘 배경색에 투명도 적용해 사용
}
```

---

## 데이터 타입

```typescript
// types/index.ts

interface CalculationHistory {
  id: string;
  toolId: string;
  input: Record<string, unknown>;
  result: Record<string, unknown>;
  createdAt: string;  // ISO 8601
}

interface Settings {
  theme: 'light' | 'dark';
  recentTools: string[];  // toolId 순서대로, 최대 5개
}

interface ToolInfo {
  id: string;
  name: string;
  path: string;
  icon: string;
  description: string;
  color: string;
}
```

---

## Canvas 도구 흐름

증명사진(`photo-resizer`)과 도장생성기(`stamp-maker`)는 Canvas API를 사용한다.

```mermaid
sequenceDiagram
    participant User
    participant Page
    participant Util
    participant Canvas

    User->>Page: 옵션 변경 / 파일 업로드
    Page->>Util: 계산 함수 호출 (photo.ts / stamp.ts)
    Util->>Canvas: drawImage / fillText / stroke
    Canvas-->>Page: 미리보기 업데이트
    User->>Page: 다운로드 클릭
    Page->>Canvas: toDataURL() / toBlob()
    Canvas-->>User: JPG·PNG·투명PNG 파일 저장
```

---

## 다크모드

- `app/layout.tsx`에서 `next-themes`의 ThemeProvider 적용 (`defaultTheme="system"`, `enableSystem`)
- HTML `<html>` 태그에 `dark` 클래스 토글 방식 (`attribute="class"`)
- Tailwind CSS v4 기반: `app/globals.css`에서 `@custom-variant dark (&:where(.dark, .dark *))` 설정
- shadcn/ui CSS 변수(`--background`, `--foreground` 등)가 자동 반응 (oklch 색상 공간)
- 설정 페이지(`/settings`)에서 light/dark/system 3가지 중 선택 가능 (Select 컴포넌트)
- next-themes가 자체적으로 localStorage persist 처리 (별도 settings.ts 호출 불필요)

---

## Tailwind CSS v4 설정

계획 시점(v3 기준)과 달리 Tailwind CSS v4가 설치됨. 설정 방식이 다르다.

| 항목 | v3 방식 (계획) | v4 방식 (실제) |
|------|--------------|--------------|
| 설정 파일 | `tailwind.config.ts` | 없음 |
| 다크모드 설정 | `darkMode: 'class'` in config | `@custom-variant dark` in CSS |
| 진입점 | `@tailwind base/components/utilities` | `@import "tailwindcss"` |
| 테마 확장 | `theme.extend` in config | `@theme inline { }` in CSS |

CSS 설정 파일: `app/globals.css`

---

## Wave별 의존성

```mermaid
graph LR
    W1[Wave 1: 공통 기반] --> W2[Wave 2: 도구 1-5]
    W1 --> W3[Wave 3: 도구 6-10]
    W2 --> W3

    W1 --> C1[types/index.ts]
    W1 --> C2[lib/constants.ts]
    W1 --> C3[lib/storage/]
    W1 --> C4[lib/utils/format.ts]
    W1 --> C5[lib/utils/share.ts]
    W1 --> C6[components/layout/]
```

Wave 3은 Wave 2 **파일을 수정하지 않는다**. 읽기 참조만 허용.
