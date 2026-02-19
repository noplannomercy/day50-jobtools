# Day 50 실행 가이드 - BP 워크플로우 적용

## 핵심 원칙
- Phase A/B/C/D 세션 분리
- Wave별 팀 생성/해체 (compact 방지)
- tester는 Phase D에서만 (개발팀/QA팀 분리)
- da가 코드 리뷰 + 빌드 검증(스모크) 겸임
- documenter(Sonnet)가 각 Wave에서 문서 실시간 반영
- 팀원 4-5명, 팀원당 5-6 태스크 (공식 권장)
- delegate mode로 팀 리드는 조율만 (Shift+Tab)
- 파일 소유권 명시로 충돌 방지

---

## 세션 1: Phase A - 계획 (Plan Mode)

```
docs/requirements.md를 읽고 IMPLEMENTATION.md를 작성해줘.

Wave 단위로 구분:
- Wave 1: 공통 (레이아웃, 네비게이션, 설정, 대시보드)
- Wave 2: 도구 1-5 (글자수, 어학점수, 증명사진, 연봉, 연차)
- Wave 3: 도구 6-10 (퇴직금, 실업급여, 학점, 도장, 문서서식)

각 Wave별로:
- 생성할 파일 목록
- 파일별 담당 역할
- 의존성
- 태스크 분해 (팀원당 5-6개)

코드 작성하지 마. 계획만.
```

→ 사람이 리뷰/승인 → 세션 종료

---

## 세션 1.5: Phase B - 문서화 (단독 세션)

```
docs/requirements.md와 docs/IMPLEMENTATION.md를 읽고 다음을 처리해줘:

1. CLAUDE.md (60줄 이내)
   - 프로젝트 개요, 기술 스택, 빌드 명령어
   - 파일 구조 규칙, 코딩 컨벤션
   - 팀원이 읽고 바로 작업 가능하도록

2. docs/ARCHITECTURE.md
   - 프로젝트 구조, 라우팅, 상태관리
   - 공통 컴포넌트/유틸리티 설계
   - Mermaid 다이어그램 포함

3. docs/IMPLEMENTATION.md 수정
   - Wave 1/2/3 각각 팀 구성 표에 documenter (Sonnet) 행 추가
     파일 소유권: CLAUDE.md, docs/*.md (문서만)
   - Wave 1/2/3 각각 태스크 분해에 documenter (3개) 추가:
     ① 팀원 작업 완료 시 docs/ARCHITECTURE.md 실제 구현 반영
     ② docs/IMPLEMENTATION.md 계획 대비 실제 차이 반영
     ③ CLAUDE.md 업데이트

코드 작성하지 마. 문서만.
```

→ 사람이 확인 → 세션 종료

---

## 세션 2: Phase C - Wave 1 (공통 기반)

```
CLAUDE.md, docs/requirements.md, docs/IMPLEMENTATION.md, docs/ARCHITECTURE.md를 읽어줘.

Wave 1만 실행해. 에이전트 팀을 만들어줘:

팀원:
- architect (Opus): Next.js 초기화, 타입 시스템, 라우팅, 공통 레이아웃
- developer (Opus): localStorage 서비스, 공통 유틸리티, 이력 관리
- ux-designer (Opus): 대시보드 UI, 네비게이션, 설정 페이지, 테마
- documenter (Sonnet): 팀원 작업 완료 시 문서 업데이트. 코드 직접 읽어서 반영.
  관리 문서: CLAUDE.md, docs/ARCHITECTURE.md

각 팀원은 구현 전에 계획을 먼저 제출해. plan approval 필수.
승인 기준: Wave 1 파일 소유권을 벗어나는 변경은 거부.

파일 소유권:
- architect: app/layout.tsx, types/, lib/constants.ts, next.config.ts
- developer: lib/storage/, lib/utils/
- ux-designer: components/layout/, components/ui/, app/page.tsx, app/settings/
- documenter: CLAUDE.md, docs/*.md (문서만)

Wave 1 범위만 TaskCreate해. 팀원당 5-6개 태스크.
완료되면 npm run build 검증 후 TeamDelete.
구현 중 나에게 질문하지 마. 문제 생기면 팀 내에서 해결해.
```

→ 팀 스폰 후 Shift+Tab으로 delegate mode 활성화
→ 빌드 확인 → 세션 종료

---

## 세션 3: Phase C - Wave 2 (도구 1-5)

```
먼저 npm run build로 Wave 1 상태를 확인해줘. 실패하면 수정 후 진행.

CLAUDE.md와 docs/ 문서를 읽고 Wave 2를 실행해.
docs/IMPLEMENTATION.md의 Wave 2 태스크 분해를 그대로 TaskCreate해.
태스크를 새로 식별하지 마. 문서에 정의된 것만 사용해.

에이전트 팀을 만들어줘:

팀원:
- developer-a (Opus): 도구 1(글자수), 도구 2(어학점수)
- developer-b (Opus): 도구 4(연봉), 도구 5(연차)
- ux-developer (Opus): 도구 3(증명사진 - Canvas/이미지 처리)
- da (Opus): 각 도구 완료 시 즉시 코드 리뷰 + npm run build 검증.
  이슈 발견 시 담당 팀원에게 SendMessage. 읽기만, 코드 수정 안 함.

plan approval 규칙:
- 코딩 팀원(developer-a, developer-b, ux-developer)은 plan approval 없이 자율 구현.
- da는 완료된 코드를 사후 리뷰.

파일 소유권:
- developer-a: app/tools/char-counter/, app/tools/score-converter/, lib/utils/char.ts, lib/utils/score.ts
- developer-b: app/tools/salary-calculator/, app/tools/annual-leave/, lib/utils/salary.ts, lib/utils/leave.ts
- ux-developer: app/tools/photo-resizer/, lib/utils/photo.ts
- da: 읽기만, 코드 수정 안 함. npm run build 실행.

기존 Wave 1 코드를 수정하지 마. 파일 소유권을 벗어나는 변경도 금지.
Wave 2 범위만 TaskCreate해. 팀원당 5-6개 태스크.
완료되면 npm run build 검증 후 TeamDelete.
```

→ 팀 스폰 후 Shift+Tab으로 delegate mode 활성화
→ 빌드 확인 → 세션 종료

---

## 세션 4: Phase C - Wave 3 (도구 6-10)

```
먼저 npm run build로 Wave 2 상태를 확인해줘. 실패하면 수정 후 진행.

CLAUDE.md와 docs/ 문서를 읽고 Wave 3를 실행해.
docs/IMPLEMENTATION.md의 Wave 3 태스크 분해를 그대로 TaskCreate해.
태스크를 새로 식별하지 마. 문서에 정의된 것만 사용해.

에이전트 팀을 만들어줘:

팀원:
- developer-a (Opus): 도구 6(퇴직금), 도구 7(실업급여)
- developer-b (Opus): 도구 8(학점), 도구 10(문서서식)
- ux-developer (Opus): 도구 9(도장생성기 - Canvas API)
- da (Opus): 각 도구 완료 시 즉시 코드 리뷰 + npm run build 검증.
  이슈 발견 시 담당 팀원에게 SendMessage. 읽기만, 코드 수정 안 함.

plan approval 규칙:
- 코딩 팀원(developer-a, developer-b, ux-developer)은 plan approval 없이 자율 구현.
- da는 완료된 코드를 사후 리뷰.

파일 소유권:
- developer-a: app/tools/severance-pay/, app/tools/unemployment/, lib/utils/severance.ts, lib/utils/unemployment.ts
- developer-b: app/tools/gpa-calculator/, app/tools/templates/, lib/utils/gpa.ts, lib/utils/templates.ts, public/templates/
- ux-developer: app/tools/stamp-maker/, lib/utils/stamp.ts
- da: 읽기만, 코드 수정 안 함. npm run build 실행.

기존 Wave 1-2 코드를 수정하지 마. 파일 소유권을 벗어나는 변경도 금지.
Wave 3 범위만 TaskCreate해. 팀원당 5-6개 태스크.
완료되면 npm run build 검증 후 TeamDelete.
```

→ 팀 스폰 후 Shift+Tab으로 delegate mode 활성화
→ 빌드 확인 → 세션 종료

---

## 세션 5: Phase D - QA (단독 세션, 팀 없이)

```
전체 프로젝트를 읽고 QA를 수행해줘.

1단계: 빌드 검증
- npm run build 확인. 실패하면 수정 우선.

2단계: 수동 스모크 테스트 (코드 읽기만)
- 각 도구 페이지 라우팅 확인 (10개 도구 전부 /tools/* 접근 가능)
- import 누락, 타입 에러 확인
- 발견된 이슈 즉시 수정

3단계: E2E 테스트 작성 (Playwright)
- 테스트 파일: tests/e2e/tools.spec.ts 단일 파일
- 도구당 최대 3개 케이스, 총 30개 이내
- 테스트 범위:
  도구 1-5: 입력 → 결과 표시 → 이력 저장
  도구 6-10: 입력 → 계산 결과 → 다운로드/출력
  공통: 대시보드 렌더링, 다크모드 토글, 설정 페이지
- 테스트 파일 여러 개 만들지 마. 단일 파일에 describe로 그룹화.

4단계: 테스트 실행 + 버그 수정
- npx playwright test 실행
- 실패 케이스만 수정. 테스트 추가하지 마.

5단계: 최종 검증
- npm run build 최종 확인

금지사항:
- 테스트 파일 2개 이상 만들지 마
- 유닛 테스트 작성하지 마
- 도구당 3개 초과 테스트 작성하지 마
- 총 30개 초과 금지
```

---

## 공식 문서 기반 체크리스트 (세션 2-4 실행 시)

### 실행 전
- [ ] .claude/settings.json에 CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1 확인
- [ ] CLAUDE.md 존재 확인 (팀원 전원이 읽음)
- [ ] IMPLEMENTATION.md에 Wave별 태스크 분해 완료

### 팀 생성 후
- [ ] Shift+Tab으로 delegate mode 활성화 (리드가 직접 구현 방지)
- [ ] plan approval 요구 확인 (팀원이 계획 먼저 제출하는지)
- [ ] 팀원 전원 스폰 확인 (Shift+↑↓)

### 실행 중
- [ ] 리드가 구현하지 않고 조율만 하는지 확인
- [ ] 파일 소유권 위반 없는지 모니터링
- [ ] da가 빌드 검증하는지 확인
- [ ] documenter가 문서 업데이트하는지 확인

### 완료 후
- [ ] npm run build 성공
- [ ] TeamDelete 실행
- [ ] 세션 종료 (/exit)

---

## Day 48/49/50 비교 체크리스트

| 항목 | Day 48 | Day 49 | Day 50 |
|------|--------|--------|--------|
| 팀원 수 | 5 (한번에) | 7 (한번에) | 4-5/Wave |
| 세션 수 | 1 | 1 | 6 |
| compact | 0 | 3+ | 목표: 0 |
| delegate mode | ❌ | ❌ | ✅ |
| plan approval | ❌ | ❌ | ✅ |
| 파일 소유권 | 미지정 | 미지정 | 명시 |
| documenter | ❌ | ✅ (효과 좋음) | ✅ (Wave별) |
| da 스모크 테스트 | ❌ | ❌ | ✅ (빌드 검증) |
| 총 소요시간 | ___분 | 65분+ | ___분 |
| 빌드 성공 | ✅ | ___ | ___ |
| 테스트 | 0 | 450+ (과잉) | 30-50 (적정) |
| 피쳐 수 | ~5 | ~5 | 10 |

## 공식 문서 출처 요약
- delegate mode: Shift+Tab (리드 조율 전용)
- plan approval: "Require plan approval before they make any changes"
- 태스크 수: "5-6 tasks per teammate keeps everyone productive"
- hooks: TeammateIdle (자동 재할당), TaskCompleted (품질 게이트)
- 한 세션 한 팀: "Clean up the current team before starting a new one"
- 파일 충돌: "Break the work so each teammate owns a different set of files"
- CLAUDE.md: "teammates read CLAUDE.md files from their working directory"