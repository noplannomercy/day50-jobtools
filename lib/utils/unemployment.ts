/**
 * 실업급여 계산 유틸리티 (2025년 기준)
 *
 * 일일급여 = 퇴직 전 3개월 평균임금 / 90일 x 60%
 * 상한: 66,000원/일 (2025년)
 * 하한: 최저시급(10,030원) x 80% x 8시간 = 64,192원/일
 */

export type RetirementReason = 'voluntary' | 'involuntary' | 'recommended'

export interface UnemploymentCalculation {
  isEligible: boolean
  ineligibleReason?: string
  dailyBenefit: number
  benefitDays: number
  totalBenefit: number
}

/** 2025년 기준 상수 */
const DAILY_BENEFIT_UPPER = 66_000
const MINIMUM_HOURLY_WAGE_2025 = 10_030
const DAILY_BENEFIT_LOWER = MINIMUM_HOURLY_WAGE_2025 * 0.8 * 8 // 64,192

/** 최소 고용보험 가입일수 (6개월 = 약 180일) */
const MIN_INSURED_DAYS = 180

/**
 * 수급기간 테이블 (나이 x 가입기간)
 *
 * 행: 가입기간 구간 (개월 단위 상한)
 * 열: [50세 미만, 50세 이상 또는 장애인]
 */
const BENEFIT_DAYS_TABLE: { maxMonths: number; under50: number; over50: number }[] = [
  { maxMonths: 12, under50: 120, over50: 120 },
  { maxMonths: 36, under50: 150, over50: 180 },
  { maxMonths: 60, under50: 180, over50: 210 },
  { maxMonths: 120, under50: 210, over50: 240 },
  { maxMonths: Infinity, under50: 240, over50: 270 },
]

/**
 * 가입기간과 나이에 따른 수급일수를 결정한다.
 */
function getBenefitDays(insuredMonths: number, age: number): number {
  const isOver50 = age >= 50

  for (const row of BENEFIT_DAYS_TABLE) {
    if (insuredMonths < row.maxMonths) {
      return isOver50 ? row.over50 : row.under50
    }
  }

  // 최상위 구간 (방어 코드)
  const last = BENEFIT_DAYS_TABLE[BENEFIT_DAYS_TABLE.length - 1]
  return isOver50 ? last.over50 : last.under50
}

/**
 * 실업급여를 계산한다.
 *
 * @param age - 만 나이
 * @param insuredMonths - 고용보험 가입기간 (개월)
 * @param reason - 퇴직사유 (voluntary: 자발적, involuntary: 비자발적, recommended: 권고사직)
 * @param avgMonthlyWage - 퇴직 전 3개월 평균임금 (월, 원)
 */
export function calculateUnemployment(
  age: number,
  insuredMonths: number,
  reason: RetirementReason,
  avgMonthlyWage: number,
): UnemploymentCalculation {
  // 자격 검증: 자발적 퇴직은 원칙적으로 수급 불가
  if (reason === 'voluntary') {
    return {
      isEligible: false,
      ineligibleReason: '자발적 퇴직(자진퇴사)은 원칙적으로 실업급여 수급 대상이 아닙니다.',
      dailyBenefit: 0,
      benefitDays: 0,
      totalBenefit: 0,
    }
  }

  // 자격 검증: 고용보험 최소 가입기간 (180일 = 약 6개월)
  const insuredDays = insuredMonths * 30
  if (insuredDays < MIN_INSURED_DAYS) {
    return {
      isEligible: false,
      ineligibleReason: `고용보험 가입기간이 최소 180일(약 6개월) 이상이어야 합니다. 현재 약 ${insuredDays}일입니다.`,
      dailyBenefit: 0,
      benefitDays: 0,
      totalBenefit: 0,
    }
  }

  // 일일급여 계산: 3개월 평균임금 / 90일 x 60%
  let dailyBenefit = Math.floor((avgMonthlyWage / 30) * 0.6)

  // 상한/하한 적용
  dailyBenefit = Math.min(dailyBenefit, DAILY_BENEFIT_UPPER)
  dailyBenefit = Math.max(dailyBenefit, DAILY_BENEFIT_LOWER)

  const benefitDays = getBenefitDays(insuredMonths, age)
  const totalBenefit = dailyBenefit * benefitDays

  return {
    isEligible: true,
    dailyBenefit,
    benefitDays,
    totalBenefit,
  }
}
