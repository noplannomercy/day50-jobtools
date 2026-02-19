'use client'

import { useState, useEffect, useMemo } from 'react'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { addRecentTool, addHistory } from '@/lib/storage'
import { calculateSalary, type SalaryCalculation } from '@/lib/utils/salary'
import { formatKRW } from '@/lib/utils/format'

const TOOL_ID = 'salary-calculator'

/** 연봉 구간 비교용 범위 생성 (-1000만 ~ +1000만, 500만 단위) */
function buildComparisonRange(base: number): number[] {
  const step = 5_000_000
  const salaries: number[] = []
  for (let offset = -step * 2; offset <= step * 2; offset += step) {
    const value = base + offset
    if (value > 0) salaries.push(value)
  }
  // 기준 연봉이 목록에 없으면 추가하고 정렬
  if (!salaries.includes(base)) {
    salaries.push(base)
    salaries.sort((a, b) => a - b)
  }
  return salaries
}

function formatShareText(result: SalaryCalculation): string {
  return [
    `[연봉계산기 결과]`,
    `연봉: ${formatKRW(result.annualSalary)}`,
    `월 세전: ${formatKRW(result.monthlyGross)}`,
    ``,
    `--- 공제 내역 ---`,
    `국민연금: ${formatKRW(result.nationalPension)}`,
    `건강보험: ${formatKRW(result.healthInsurance)}`,
    `장기요양: ${formatKRW(result.longTermCare)}`,
    `고용보험: ${formatKRW(result.employmentInsurance)}`,
    `소득세: ${formatKRW(result.incomeTax)}`,
    `지방소득세: ${formatKRW(result.localIncomeTax)}`,
    `총 공제액: ${formatKRW(result.totalDeduction)}`,
    ``,
    `월 실수령액: ${formatKRW(result.monthlyNet)}`,
    `연 실수령액: ${formatKRW(result.annualNet)}`,
  ].join('\n')
}

export default function SalaryCalculatorPage() {
  const [annualSalary, setAnnualSalary] = useState('')
  const [dependents, setDependents] = useState('0')
  const [result, setResult] = useState<SalaryCalculation | null>(null)

  useEffect(() => {
    addRecentTool(TOOL_ID)
  }, [])

  const handleCalculate = () => {
    const salary = parseInt(annualSalary.replace(/,/g, ''), 10)
    const deps = parseInt(dependents, 10)

    if (isNaN(salary) || salary <= 0) return
    if (isNaN(deps) || deps < 0) return

    const calc = calculateSalary(salary, deps)
    setResult(calc)

    addHistory(
      TOOL_ID,
      { annualSalary: salary, dependents: deps },
      { monthlyNet: calc.monthlyNet, annualNet: calc.annualNet, totalDeduction: calc.totalDeduction }
    )
  }

  const comparisonData = useMemo(() => {
    if (!result) return []
    const deps = parseInt(dependents, 10) || 0
    return buildComparisonRange(result.annualSalary).map((salary) => ({
      salary,
      calc: calculateSalary(salary, deps),
      isCurrent: salary === result.annualSalary,
    }))
  }, [result, dependents])

  const shareText = result ? formatShareText(result) : undefined

  return (
    <ToolLayout title="연봉계산기" toolId={TOOL_ID} shareText={shareText}>
      {/* 입력 영역 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">연봉 정보 입력</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="salary" className="block text-sm font-medium mb-1">
              연봉 (원)
            </label>
            <Input
              id="salary"
              type="text"
              inputMode="numeric"
              placeholder="예: 40000000"
              value={annualSalary}
              onChange={(e) => setAnnualSalary(e.target.value.replace(/[^0-9]/g, ''))}
            />
            {annualSalary && (
              <p className="mt-1 text-xs text-muted-foreground">
                {formatKRW(parseInt(annualSalary, 10) || 0)}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="dependents" className="block text-sm font-medium mb-1">
              부양가족 수 (본인 제외)
            </label>
            <Input
              id="dependents"
              type="number"
              min="0"
              max="10"
              value={dependents}
              onChange={(e) => setDependents(e.target.value)}
            />
          </div>

          <Button onClick={handleCalculate} className="w-full">
            계산하기
          </Button>
        </CardContent>
      </Card>

      {/* 결과 영역 */}
      {result && (
        <div className="mt-6 space-y-6">
          {/* 실수령액 요약 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">실수령액</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg bg-primary/10 p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">월 실수령액</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatKRW(result.monthlyNet)}
                  </p>
                </div>
                <div className="rounded-lg bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">연 실수령액</p>
                  <p className="text-2xl font-bold">{formatKRW(result.annualNet)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 공제 상세 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">공제 내역</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">월 세전 급여</span>
                  <span className="font-medium">{formatKRW(result.monthlyGross)}</span>
                </div>

                <div className="border-t pt-3 space-y-2">
                  <p className="text-sm font-medium">4대보험</p>
                  <DeductionRow label="국민연금 (4.5%)" amount={result.nationalPension} />
                  <DeductionRow label="건강보험 (3.545%)" amount={result.healthInsurance} />
                  <DeductionRow label="장기요양 (건강보험 x 12.95%)" amount={result.longTermCare} />
                  <DeductionRow label="고용보험 (0.9%)" amount={result.employmentInsurance} />
                </div>

                <div className="border-t pt-3 space-y-2">
                  <p className="text-sm font-medium">세금</p>
                  <DeductionRow label="소득세" amount={result.incomeTax} />
                  <DeductionRow label="지방소득세 (소득세 x 10%)" amount={result.localIncomeTax} />
                </div>

                <div className="border-t pt-3 flex justify-between text-sm font-semibold">
                  <span>총 공제액</span>
                  <span className="text-destructive">{formatKRW(result.totalDeduction)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 연봉 구간 비교 */}
          {comparisonData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">연봉 구간 비교</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left">
                        <th className="pb-2 pr-4 font-medium">연봉</th>
                        <th className="pb-2 pr-4 font-medium">월 세전</th>
                        <th className="pb-2 pr-4 font-medium">공제액</th>
                        <th className="pb-2 font-medium">월 실수령</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonData.map(({ salary, calc, isCurrent }) => (
                        <tr
                          key={salary}
                          className={
                            isCurrent
                              ? 'bg-primary/10 font-semibold'
                              : 'border-b'
                          }
                        >
                          <td className="py-2 pr-4">
                            {formatKRW(salary)}
                            {isCurrent && (
                              <Badge variant="secondary" className="ml-2 text-xs">
                                현재
                              </Badge>
                            )}
                          </td>
                          <td className="py-2 pr-4">{formatKRW(calc.monthlyGross)}</td>
                          <td className="py-2 pr-4">{formatKRW(calc.totalDeduction)}</td>
                          <td className="py-2">{formatKRW(calc.monthlyNet)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          <p className="text-xs text-muted-foreground">
            * 2025년 기준 4대보험 요율 및 간이세액표 기반 계산입니다. 실제 수령액과 차이가 있을 수 있습니다.
          </p>
        </div>
      )}
    </ToolLayout>
  )
}

/** 공제 항목 행 */
function DeductionRow({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span>{formatKRW(amount)}</span>
    </div>
  )
}
