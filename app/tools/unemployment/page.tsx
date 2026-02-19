'use client'

import { useState, useEffect } from 'react'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { addRecentTool, addHistory } from '@/lib/storage'
import {
  calculateUnemployment,
  type UnemploymentCalculation,
  type RetirementReason,
} from '@/lib/utils/unemployment'
import { formatKRW } from '@/lib/utils/format'

const TOOL_ID = 'unemployment'

const REASON_LABELS: Record<RetirementReason, string> = {
  voluntary: '자발적 퇴직 (자진퇴사)',
  involuntary: '비자발적 퇴직 (해고/계약만료 등)',
  recommended: '권고사직',
}

function formatShareText(result: UnemploymentCalculation, age: number, insuredMonths: number, reason: RetirementReason): string {
  if (!result.isEligible) {
    return [
      '[실업급여계산기 결과]',
      `나이: 만 ${age}세`,
      `고용보험 가입기간: ${insuredMonths}개월`,
      `퇴직사유: ${REASON_LABELS[reason]}`,
      '',
      `수급자격: 불가`,
      `사유: ${result.ineligibleReason}`,
    ].join('\n')
  }

  return [
    '[실업급여계산기 결과]',
    `나이: 만 ${age}세`,
    `고용보험 가입기간: ${insuredMonths}개월`,
    `퇴직사유: ${REASON_LABELS[reason]}`,
    '',
    '--- 계산 결과 ---',
    `수급자격: 있음`,
    `일일 실업급여: ${formatKRW(result.dailyBenefit)}`,
    `수급기간: ${result.benefitDays}일`,
    `총 수급액: ${formatKRW(result.totalBenefit)}`,
  ].join('\n')
}

export default function UnemploymentPage() {
  const [age, setAge] = useState('')
  const [insuredMonths, setInsuredMonths] = useState('')
  const [reason, setReason] = useState<RetirementReason | ''>('')
  const [avgWage, setAvgWage] = useState('')
  const [result, setResult] = useState<UnemploymentCalculation | null>(null)

  useEffect(() => {
    addRecentTool(TOOL_ID)
  }, [])

  const handleCalculate = () => {
    const ageNum = parseInt(age, 10)
    const monthsNum = parseInt(insuredMonths, 10)
    const wageNum = parseInt(avgWage.replace(/,/g, ''), 10)

    if (isNaN(ageNum) || ageNum < 0 || ageNum > 120) return
    if (isNaN(monthsNum) || monthsNum < 0) return
    if (!reason) return
    if (isNaN(wageNum) || wageNum <= 0) return

    const calc = calculateUnemployment(ageNum, monthsNum, reason, wageNum)
    setResult(calc)

    addHistory(
      TOOL_ID,
      { age: ageNum, insuredMonths: monthsNum, reason, avgMonthlyWage: wageNum },
      { isEligible: calc.isEligible, dailyBenefit: calc.dailyBenefit, totalBenefit: calc.totalBenefit },
    )
  }

  const shareText = result && reason
    ? formatShareText(result, parseInt(age, 10), parseInt(insuredMonths, 10), reason)
    : undefined

  return (
    <ToolLayout title="실업급여계산기" toolId={TOOL_ID} shareText={shareText}>
      {/* 입력 영역 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">실업급여 정보 입력</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="age" className="block text-sm font-medium mb-1">
                만 나이
              </label>
              <Input
                id="age"
                type="number"
                min="0"
                max="120"
                placeholder="예: 35"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="insuredMonths" className="block text-sm font-medium mb-1">
                고용보험 가입기간 (개월)
              </label>
              <Input
                id="insuredMonths"
                type="number"
                min="0"
                placeholder="예: 24"
                value={insuredMonths}
                onChange={(e) => setInsuredMonths(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">퇴직 사유</label>
            <Select value={reason} onValueChange={(value) => setReason(value as RetirementReason)}>
              <SelectTrigger>
                <SelectValue placeholder="퇴직 사유를 선택하세요" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="involuntary">{REASON_LABELS.involuntary}</SelectItem>
                <SelectItem value="recommended">{REASON_LABELS.recommended}</SelectItem>
                <SelectItem value="voluntary">{REASON_LABELS.voluntary}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="avgWage" className="block text-sm font-medium mb-1">
              퇴직 전 3개월 평균임금 (월, 원)
            </label>
            <Input
              id="avgWage"
              type="text"
              inputMode="numeric"
              placeholder="예: 3000000"
              value={avgWage}
              onChange={(e) => setAvgWage(e.target.value.replace(/[^0-9]/g, ''))}
            />
            {avgWage && (
              <p className="mt-1 text-xs text-muted-foreground">
                {formatKRW(parseInt(avgWage, 10) || 0)}
              </p>
            )}
          </div>

          <Button onClick={handleCalculate} className="w-full">
            계산하기
          </Button>
        </CardContent>
      </Card>

      {/* 결과 영역 */}
      {result && (
        <div className="mt-6 space-y-6">
          {/* 수급자격 판정 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">수급자격 판정</CardTitle>
            </CardHeader>
            <CardContent>
              {result.isEligible ? (
                <div className="rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-green-800 dark:text-green-300">
                      실업급여 수급 자격이 있습니다
                    </p>
                    <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                      아래 계산된 금액은 예상 수급액입니다.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 p-4 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-red-800 dark:text-red-300">
                      실업급여 수급 자격이 없습니다
                    </p>
                    {result.ineligibleReason && (
                      <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                        {result.ineligibleReason}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 수급액 상세 (자격이 있는 경우만 표시) */}
          {result.isEligible && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">예상 수급액</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg bg-primary/10 p-6 text-center mb-4">
                    <p className="text-sm text-muted-foreground mb-1">총 예상 수급액</p>
                    <p className="text-3xl font-bold text-primary">
                      {formatKRW(result.totalBenefit)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-muted p-4 text-center">
                      <p className="text-sm text-muted-foreground mb-1">일일 실업급여</p>
                      <p className="text-lg font-semibold">{formatKRW(result.dailyBenefit)}</p>
                    </div>
                    <div className="rounded-lg bg-muted p-4 text-center">
                      <p className="text-sm text-muted-foreground mb-1">수급기간</p>
                      <p className="text-lg font-semibold">{result.benefitDays}일</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">계산 상세</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <DetailRow label="퇴직 전 3개월 평균임금" value={formatKRW(parseInt(avgWage, 10) || 0)} />
                    <DetailRow label="일일 평균임금 (월급 / 30일)" value={formatKRW(Math.floor((parseInt(avgWage, 10) || 0) / 30))} />
                    <DetailRow label="급여율" value="60%" />
                    <div className="border-t pt-3">
                      <DetailRow label="일일 실업급여" value={formatKRW(result.dailyBenefit)} />
                      <p className="text-xs text-muted-foreground mt-1">
                        상한: 66,000원/일, 하한: 64,192원/일 (2025년 기준)
                      </p>
                    </div>
                    <div className="border-t pt-3">
                      <DetailRow label="수급기간" value={`${result.benefitDays}일`} />
                    </div>
                    <div className="border-t pt-3 flex justify-between text-sm font-semibold">
                      <span>총 예상 수급액</span>
                      <span className="text-primary">{formatKRW(result.totalBenefit)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          <p className="text-xs text-muted-foreground">
            * 2025년 기준 실업급여 상한/하한 적용. 실제 수급액과 차이가 있을 수 있습니다.
          </p>
        </div>
      )}
    </ToolLayout>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}
