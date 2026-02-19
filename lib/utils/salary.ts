/**
 * 연봉계산기 유틸리티 (2025년 기준)
 *
 * 4대보험료율 및 소득세 간이세액표 기반 월 실수령액 계산.
 * 모든 금액은 원(KRW) 단위, 소수점 이하 반올림.
 */

export interface SalaryCalculation {
  annualSalary: number
  monthlyGross: number
  nationalPension: number
  healthInsurance: number
  longTermCare: number
  employmentInsurance: number
  incomeTax: number
  localIncomeTax: number
  totalDeduction: number
  monthlyNet: number
  annualNet: number
}

/** 2025년 국민연금 월 상한액 */
const NATIONAL_PENSION_CAP = 617_700

/** 2025년 4대보험 요율 (근로자 부담분) */
const RATES = {
  nationalPension: 0.045,
  healthInsurance: 0.03545,
  longTermCare: 0.1295,
  employmentInsurance: 0.009,
} as const

/**
 * 과세표준 구간별 세율 (2025년 소득세법)
 * 각 항목: [구간 상한, 세율, 누진공제액]
 * 상한이 Infinity인 구간이 최고세율 구간.
 */
const TAX_BRACKETS: readonly [number, number, number][] = [
  [14_000_000, 0.06, 0],
  [50_000_000, 0.15, 1_260_000],
  [88_000_000, 0.24, 5_760_000],
  [150_000_000, 0.35, 14_900_000],
  [300_000_000, 0.38, 19_400_000],
  [500_000_000, 0.40, 25_400_000],
  [1_000_000_000, 0.42, 35_400_000],
  [Infinity, 0.45, 65_400_000],
]

/** 부양가족 1인당 월 세액 감면(근사치) */
const DEPENDENT_DEDUCTION_PER_MONTH = 12_500

/**
 * 근로소득공제 계산 (연간 총급여 기준)
 *
 * 2025년 소득세법 제47조:
 * - 500만원 이하: 70%
 * - 500만~1,500만원: 350만 + 초과분 40%
 * - 1,500만~4,500만원: 750만 + 초과분 15%
 * - 4,500만~1억원: 1,200만 + 초과분 5%
 * - 1억원 초과: 1,475만 + 초과분 2%
 */
function earnedIncomeDeduction(annualSalary: number): number {
  if (annualSalary <= 5_000_000) {
    return annualSalary * 0.7
  }
  if (annualSalary <= 15_000_000) {
    return 3_500_000 + (annualSalary - 5_000_000) * 0.4
  }
  if (annualSalary <= 45_000_000) {
    return 7_500_000 + (annualSalary - 15_000_000) * 0.15
  }
  if (annualSalary <= 100_000_000) {
    return 12_000_000 + (annualSalary - 45_000_000) * 0.05
  }
  return 14_750_000 + (annualSalary - 100_000_000) * 0.02
}

/**
 * 과세표준에 대한 산출세액 (누진세율 적용)
 */
function calculateTaxByBracket(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0

  for (const [upper, rate, progressiveDeduction] of TAX_BRACKETS) {
    if (taxableIncome <= upper) {
      return taxableIncome * rate - progressiveDeduction
    }
  }
  return 0
}

/**
 * 간이세액 방식 월 소득세 계산
 *
 * 1. 월급여를 12배하여 연간 총급여 산출
 * 2. 근로소득공제 적용 -> 근로소득금액
 * 3. 인적공제 적용 (본인 150만 + 부양가족 × 150만)
 * 4. 국민연금 공제 (연간), 건강보험+장기요양 공제
 * 5. 근로소득세액공제 적용
 * 6. 연간 산출세액 / 12 = 월 소득세
 */
function calculateMonthlyIncomeTax(
  monthlyGross: number,
  dependents: number,
  nationalPension: number,
  healthInsurance: number,
  longTermCare: number
): number {
  const annualGross = monthlyGross * 12

  // 근로소득공제
  const incomeDeduction = earnedIncomeDeduction(annualGross)
  const earnedIncome = annualGross - incomeDeduction

  // 인적공제: 본인(1) + 부양가족
  const personalExemption = (1 + dependents) * 1_500_000

  // 연금보험료 공제 (연간)
  const pensionDeduction = nationalPension * 12

  // 건강보험료 + 장기요양보험료 공제 (연간)
  const healthDeduction = (healthInsurance + longTermCare) * 12

  // 표준세액공제 (특별공제 미적용 시): 13만원
  const standardTaxCredit = 130_000

  // 과세표준
  const taxableIncome = Math.max(
    0,
    earnedIncome - personalExemption - pensionDeduction - healthDeduction
  )

  // 산출세액
  const calculatedTax = calculateTaxByBracket(taxableIncome)

  // 근로소득세액공제
  let earnedIncomeTaxCredit: number
  if (calculatedTax <= 1_300_000) {
    earnedIncomeTaxCredit = calculatedTax * 0.55
  } else {
    earnedIncomeTaxCredit = 715_000 + (calculatedTax - 1_300_000) * 0.3
  }

  // 근로소득세액공제 한도
  if (annualGross <= 33_000_000) {
    earnedIncomeTaxCredit = Math.min(earnedIncomeTaxCredit, 740_000)
  } else if (annualGross <= 70_000_000) {
    earnedIncomeTaxCredit = Math.min(
      earnedIncomeTaxCredit,
      Math.max(740_000 - (annualGross - 33_000_000) * 0.008, 660_000)
    )
  } else {
    earnedIncomeTaxCredit = Math.min(
      earnedIncomeTaxCredit,
      Math.max(660_000 - (annualGross - 70_000_000) * 0.5, 500_000)
    )
  }

  const annualTax = Math.max(0, calculatedTax - earnedIncomeTaxCredit - standardTaxCredit)
  const monthlyTax = Math.round(annualTax / 12)

  return monthlyTax
}

/**
 * 연봉과 부양가족 수를 받아 월 실수령액을 계산한다.
 *
 * @param annualSalary - 연봉 (원, 양수)
 * @param dependents - 부양가족 수 (0 이상 정수, 본인 제외)
 * @returns 4대보험, 소득세, 월/연 실수령액 상세 내역
 */
export function calculateSalary(
  annualSalary: number,
  dependents: number
): SalaryCalculation {
  const monthlyGross = Math.round(annualSalary / 12)

  // 4대보험 (근로자 부담분)
  const nationalPension = Math.min(
    Math.round(monthlyGross * RATES.nationalPension),
    NATIONAL_PENSION_CAP
  )
  const healthInsurance = Math.round(monthlyGross * RATES.healthInsurance)
  const longTermCare = Math.round(healthInsurance * RATES.longTermCare)
  const employmentInsurance = Math.round(monthlyGross * RATES.employmentInsurance)

  // 소득세 (간이세액표 방식)
  const baseTax = calculateMonthlyIncomeTax(
    monthlyGross,
    0,
    nationalPension,
    healthInsurance,
    longTermCare
  )

  // 부양가족 감면 적용
  const incomeTax = Math.max(0, baseTax - dependents * DEPENDENT_DEDUCTION_PER_MONTH)

  // 지방소득세 = 소득세 × 10%
  const localIncomeTax = Math.round(incomeTax * 0.1)

  const totalDeduction =
    nationalPension +
    healthInsurance +
    longTermCare +
    employmentInsurance +
    incomeTax +
    localIncomeTax

  const monthlyNet = monthlyGross - totalDeduction
  const annualNet = monthlyNet * 12

  return {
    annualSalary,
    monthlyGross,
    nationalPension,
    healthInsurance,
    longTermCare,
    employmentInsurance,
    incomeTax,
    localIncomeTax,
    totalDeduction,
    monthlyNet,
    annualNet,
  }
}
