/**
 * 어학점수 변환 유틸리티
 *
 * 환산표는 ETS, British Council, 서울대 TEPS 공식 환산표를 기반으로
 * 합리적인 근사값을 사용합니다.
 */

export type TestType = 'TOEIC' | 'TOEFL' | 'IELTS' | 'TEPS'

export interface ScoreConversion {
  TOEIC: number
  TOEFL: number
  IELTS: number
  TEPS: number
  grade: '상' | '중' | '하'
}

export interface CorporateCutoff {
  company: string
  TOEIC: number
  TOEFL?: number
  IELTS?: number
  TEPS?: number
}

/** 각 시험의 유효 점수 범위 */
export const SCORE_RANGES: Record<TestType, { min: number; max: number; step: number }> = {
  TOEIC: { min: 10, max: 990, step: 5 },
  TOEFL: { min: 0, max: 120, step: 1 },
  IELTS: { min: 1, max: 9, step: 0.5 },
  TEPS: { min: 0, max: 600, step: 1 },
}

/**
 * 환산 기준표 (대표 구간)
 * 각 행: [TOEIC, TOEFL, IELTS, TEPS]
 * 하한에서 상한 순으로 정렬
 */
const CONVERSION_TABLE: [number, number, number, number][] = [
  [990, 120, 9.0, 600],
  [970, 116, 8.5, 570],
  [945, 110, 8.0, 530],
  [905, 102, 7.5, 490],
  [860, 95, 7.0, 452],
  [810, 86, 6.5, 410],
  [760, 78, 6.0, 370],
  [700, 68, 5.5, 327],
  [640, 60, 5.0, 282],
  [570, 52, 4.5, 237],
  [500, 43, 4.0, 195],
  [420, 35, 3.5, 155],
  [340, 27, 3.0, 120],
  [255, 19, 2.5, 85],
  [170, 12, 2.0, 55],
  [100, 5, 1.5, 30],
  [10, 0, 1.0, 0],
]

/** 시험 종류별 테이블 인덱스 */
const TEST_INDEX: Record<TestType, number> = {
  TOEIC: 0,
  TOEFL: 1,
  IELTS: 2,
  TEPS: 3,
}

/**
 * 선형 보간으로 정확한 환산값 계산
 * 입력 시험의 점수를 기준으로 다른 시험 점수를 보간합니다.
 */
function interpolate(
  inputIndex: number,
  inputScore: number,
  outputIndex: number
): number {
  // 테이블 상한/하한 범위 밖이면 경계값 반환
  if (inputScore >= CONVERSION_TABLE[0][inputIndex]) {
    return CONVERSION_TABLE[0][outputIndex]
  }
  if (inputScore <= CONVERSION_TABLE[CONVERSION_TABLE.length - 1][inputIndex]) {
    return CONVERSION_TABLE[CONVERSION_TABLE.length - 1][outputIndex]
  }

  // 입력 점수가 포함되는 구간 찾기
  for (let i = 0; i < CONVERSION_TABLE.length - 1; i++) {
    const upper = CONVERSION_TABLE[i][inputIndex]
    const lower = CONVERSION_TABLE[i + 1][inputIndex]

    if (inputScore <= upper && inputScore >= lower) {
      // 두 점 사이의 비율 계산
      const ratio = upper === lower
        ? 0
        : (inputScore - lower) / (upper - lower)

      const outUpper = CONVERSION_TABLE[i][outputIndex]
      const outLower = CONVERSION_TABLE[i + 1][outputIndex]
      return outLower + ratio * (outUpper - outLower)
    }
  }

  return CONVERSION_TABLE[CONVERSION_TABLE.length - 1][outputIndex]
}

/** 환산값을 각 시험의 유효 단위로 반올림 */
function roundToStep(value: number, testType: TestType): number {
  const { min, max, step } = SCORE_RANGES[testType]
  const rounded = Math.round(value / step) * step
  return Math.max(min, Math.min(max, rounded))
}

/** 등급 판정 (TOEIC 기준 상위 비율) */
function getGrade(toeicScore: number): '상' | '중' | '하' {
  if (toeicScore >= 860) return '상'
  if (toeicScore >= 600) return '중'
  return '하'
}

/** 입력 점수가 유효 범위 내인지 확인 */
export function isValidScore(testType: TestType, score: number): boolean {
  const range = SCORE_RANGES[testType]
  return score >= range.min && score <= range.max
}

/**
 * 어학점수 상호 변환
 * 입력된 시험 종류와 점수를 기반으로 4개 시험의 환산 점수를 반환합니다.
 */
export function convertScore(testType: TestType, score: number): ScoreConversion {
  const inputIdx = TEST_INDEX[testType]

  const toeicRaw = testType === 'TOEIC'
    ? score
    : interpolate(inputIdx, score, TEST_INDEX.TOEIC)

  const toflRaw = testType === 'TOEFL'
    ? score
    : interpolate(inputIdx, score, TEST_INDEX.TOEFL)

  const ieltsRaw = testType === 'IELTS'
    ? score
    : interpolate(inputIdx, score, TEST_INDEX.IELTS)

  const tepsRaw = testType === 'TEPS'
    ? score
    : interpolate(inputIdx, score, TEST_INDEX.TEPS)

  const toeic = roundToStep(toeicRaw, 'TOEIC')

  return {
    TOEIC: toeic,
    TOEFL: roundToStep(toflRaw, 'TOEFL'),
    IELTS: roundToStep(ieltsRaw, 'IELTS'),
    TEPS: roundToStep(tepsRaw, 'TEPS'),
    grade: getGrade(toeic),
  }
}

/** 주요 기업 어학 커트라인 (2025년 기준 공개 자료 기반) */
export const CORPORATE_CUTOFFS: CorporateCutoff[] = [
  { company: '삼성전자', TOEIC: 800, TOEFL: 86, IELTS: 6.5, TEPS: 410 },
  { company: '현대자동차', TOEIC: 800, TOEFL: 86, IELTS: 6.5, TEPS: 410 },
  { company: 'SK하이닉스', TOEIC: 800, TOEFL: 86, IELTS: 6.5, TEPS: 410 },
  { company: 'LG전자', TOEIC: 770, TOEFL: 80, IELTS: 6.0, TEPS: 375 },
  { company: '포스코', TOEIC: 750, TOEFL: 78, IELTS: 6.0, TEPS: 370 },
  { company: 'CJ그룹', TOEIC: 750, TOEFL: 78, IELTS: 6.0, TEPS: 370 },
  { company: '한국전력 (공기업)', TOEIC: 700, TOEFL: 68, IELTS: 5.5, TEPS: 327 },
  { company: '국민건강보험공단', TOEIC: 700, TOEFL: 68, IELTS: 5.5, TEPS: 327 },
]
