/**
 * 퇴직금 계산 유틸리티 (2025년 퇴직소득세 기준)
 *
 * 퇴직금 = (3개월 평균임금 / 3) x (재직일수 / 365)
 * 퇴직소득세는 근속연수 공제, 환산급여 공제, 누진세율을 적용하여 산출한다.
 */

export interface SeveranceCalculation {
  workingDays: number
  averageMonthlyWage: number
  severancePay: number
  retirementIncomeTax: number
  localTax: number
  netSeverance: number
}

/** 소득세 누진세율 구간 (과세표준 상한, 세율, 누진공제) */
const INCOME_TAX_BRACKETS: readonly { limit: number; rate: number; deduction: number }[] = [
  { limit: 14_000_000, rate: 0.06, deduction: 0 },
  { limit: 50_000_000, rate: 0.15, deduction: 1_260_000 },
  { limit: 88_000_000, rate: 0.24, deduction: 5_760_000 },
  { limit: 150_000_000, rate: 0.35, deduction: 15_440_000 },
  { limit: 300_000_000, rate: 0.38, deduction: 19_940_000 },
  { limit: 500_000_000, rate: 0.40, deduction: 25_940_000 },
  { limit: 1_000_000_000, rate: 0.42, deduction: 35_940_000 },
  { limit: Infinity, rate: 0.45, deduction: 65_940_000 },
]

/**
 * 근속연수를 일수로부터 계산한다.
 * 1년 미만은 1년으로 올림 처리 (세법 기준).
 */
function getServiceYears(workingDays: number): number {
  return Math.max(1, Math.ceil(workingDays / 365))
}

/** 근속연수 공제액 계산 */
function calcServiceYearsDeduction(serviceYears: number): number {
  if (serviceYears <= 5) {
    return 300_000 * serviceYears
  }
  if (serviceYears <= 10) {
    return 1_500_000 + 500_000 * (serviceYears - 5)
  }
  if (serviceYears <= 20) {
    return 4_000_000 + 800_000 * (serviceYears - 10)
  }
  return 12_000_000 + 1_200_000 * (serviceYears - 20)
}

/** 환산급여 공제액 계산 */
function calcConvertedWageDeduction(convertedWage: number): number {
  if (convertedWage <= 0) return 0
  if (convertedWage <= 8_000_000) return convertedWage
  if (convertedWage <= 70_000_000) {
    return 8_000_000 + (convertedWage - 8_000_000) * 0.6
  }
  if (convertedWage <= 100_000_000) {
    return 45_200_000 + (convertedWage - 70_000_000) * 0.55
  }
  if (convertedWage <= 300_000_000) {
    return 64_700_000 + (convertedWage - 100_000_000) * 0.45
  }
  return 154_700_000 + (convertedWage - 300_000_000) * 0.35
}

/** 누진세율을 적용한 산출세액 계산 */
function calcProgressiveTax(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0

  for (const bracket of INCOME_TAX_BRACKETS) {
    if (taxableIncome <= bracket.limit) {
      return taxableIncome * bracket.rate - bracket.deduction
    }
  }
  // 최상위 구간 (방어 코드 — 실질적으로 도달하지 않음)
  const last = INCOME_TAX_BRACKETS[INCOME_TAX_BRACKETS.length - 1]
  return taxableIncome * last.rate - last.deduction
}

/**
 * 퇴직소득세를 계산한다.
 *
 * 1. 퇴직급여액 = 퇴직금
 * 2. 근속연수 공제 적용
 * 3. 환산급여 = (퇴직급여 - 근속연수공제) x 12 / 근속연수
 * 4. 환산급여 공제 적용
 * 5. 과세표준 = 환산급여 - 환산급여공제
 * 6. 산출세액 = 과세표준에 누진세율 적용
 * 7. 퇴직소득세 = 산출세액 x 근속연수 / 12
 */
function calcRetirementIncomeTax(severancePay: number, workingDays: number): number {
  if (severancePay <= 0) return 0

  const serviceYears = getServiceYears(workingDays)
  const serviceDeduction = calcServiceYearsDeduction(serviceYears)

  const afterServiceDeduction = Math.max(0, severancePay - serviceDeduction)
  const convertedWage = serviceYears > 0 ? (afterServiceDeduction * 12) / serviceYears : 0
  const convertedDeduction = calcConvertedWageDeduction(convertedWage)

  const taxableIncome = Math.max(0, convertedWage - convertedDeduction)
  const computedTax = calcProgressiveTax(taxableIncome)

  const retirementTax = (computedTax * serviceYears) / 12
  return Math.max(0, Math.floor(retirementTax))
}

/**
 * 퇴직금을 계산한다.
 *
 * @param joinDate - 입사일
 * @param leaveDate - 퇴사일
 * @param avgMonthlyWage - 퇴직 전 3개월 평균임금 (원)
 * @param previousSettlements - 중간정산 금액 (원), 기본값 0
 */
export function calculateSeverance(
  joinDate: Date,
  leaveDate: Date,
  avgMonthlyWage: number,
  previousSettlements: number = 0,
): SeveranceCalculation {
  const joinUTC = Date.UTC(joinDate.getFullYear(), joinDate.getMonth(), joinDate.getDate())
  const leaveUTC = Date.UTC(leaveDate.getFullYear(), leaveDate.getMonth(), leaveDate.getDate())
  const workingDays = Math.max(0, Math.round((leaveUTC - joinUTC) / (1000 * 60 * 60 * 24)))

  // 퇴직금 = (3개월 평균임금 / 3) x (재직일수 / 365)
  const grossSeverance = (avgMonthlyWage / 3) * (workingDays / 365)
  const severancePay = Math.max(0, Math.floor(grossSeverance) - previousSettlements)

  const retirementIncomeTax = calcRetirementIncomeTax(severancePay, workingDays)
  const localTax = Math.floor(retirementIncomeTax * 0.1)
  const netSeverance = severancePay - retirementIncomeTax - localTax

  return {
    workingDays,
    averageMonthlyWage: avgMonthlyWage,
    severancePay,
    retirementIncomeTax,
    localTax,
    netSeverance,
  }
}
