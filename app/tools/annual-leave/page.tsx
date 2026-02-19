'use client'

import { useState, useEffect } from 'react'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { addRecentTool, addHistory } from '@/lib/storage'
import { calculateLeave, type LeaveCalculation } from '@/lib/utils/leave'
import { formatKRW } from '@/lib/utils/format'

const TOOL_ID = 'annual-leave'

function formatShareText(result: LeaveCalculation, joinDateStr: string): string {
  const lines = [
    `[연차/근속연수 계산 결과]`,
    `입사일: ${joinDateStr}`,
    `근속기간: ${result.yearsOfService}년 ${result.monthsOfService}개월 ${result.daysOfService}일`,
    `총 근속일수: ${result.totalDays.toLocaleString('ko-KR')}일`,
    ``,
    `법정 연차: ${result.annualLeave}일`,
    `잔여 연차: ${result.remainingLeave}일`,
  ]
  if (result.leaveAllowance > 0) {
    lines.push(`연차수당: ${formatKRW(result.leaveAllowance)}`)
  }
  return lines.join('\n')
}

export default function AnnualLeavePage() {
  const [joinDate, setJoinDate] = useState('')
  const [usedLeave, setUsedLeave] = useState('0')
  const [dailyWage, setDailyWage] = useState('')
  const [result, setResult] = useState<LeaveCalculation | null>(null)

  useEffect(() => {
    addRecentTool(TOOL_ID)
  }, [])

  const handleCalculate = () => {
    if (!joinDate) return

    const join = new Date(joinDate)
    if (isNaN(join.getTime())) return

    const today = new Date()
    if (join > today) return

    const used = parseInt(usedLeave, 10) || 0
    const wage = parseInt(dailyWage.replace(/,/g, ''), 10) || 0

    const calc = calculateLeave(join, today, Math.max(0, used), Math.max(0, wage))
    setResult(calc)

    addHistory(
      TOOL_ID,
      { joinDate: join.toISOString(), usedLeave: used },
      {
        annualLeave: calc.annualLeave,
        remainingLeave: calc.remainingLeave,
        leaveAllowance: calc.leaveAllowance,
      }
    )
  }

  const shareText = result ? formatShareText(result, joinDate) : undefined

  return (
    <ToolLayout title="연차/근속연수 계산기" toolId={TOOL_ID} shareText={shareText}>
      {/* 입력 영역 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">근무 정보 입력</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="joinDate" className="block text-sm font-medium mb-1">
              입사일
            </label>
            <Input
              id="joinDate"
              type="date"
              value={joinDate}
              onChange={(e) => setJoinDate(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="usedLeave" className="block text-sm font-medium mb-1">
              사용한 연차 (일)
            </label>
            <Input
              id="usedLeave"
              type="number"
              min="0"
              value={usedLeave}
              onChange={(e) => setUsedLeave(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="dailyWage" className="block text-sm font-medium mb-1">
              통상일급 (원, 선택)
            </label>
            <Input
              id="dailyWage"
              type="text"
              inputMode="numeric"
              placeholder="연차수당 계산 시 입력"
              value={dailyWage}
              onChange={(e) => setDailyWage(e.target.value.replace(/[^0-9]/g, ''))}
            />
            {dailyWage && (
              <p className="mt-1 text-xs text-muted-foreground">
                {formatKRW(parseInt(dailyWage, 10) || 0)}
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
          {/* 근속기간 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">근속기간</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatBox label="년" value={result.yearsOfService} unit="년" />
                <StatBox label="월" value={result.monthsOfService} unit="개월" />
                <StatBox label="일" value={result.daysOfService} unit="일" />
                <StatBox
                  label="총 일수"
                  value={result.totalDays.toLocaleString('ko-KR')}
                  unit="일"
                />
              </div>
            </CardContent>
          </Card>

          {/* 연차 정보 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">연차 정보</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-lg bg-primary/10 p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">법정 연차</p>
                    <p className="text-2xl font-bold text-primary">{result.annualLeave}일</p>
                  </div>
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">사용 연차</p>
                    <p className="text-2xl font-bold">
                      {result.annualLeave - result.remainingLeave}일
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">잔여 연차</p>
                    <p className="text-2xl font-bold">{result.remainingLeave}일</p>
                    {result.remainingLeave === 0 && (
                      <Badge variant="destructive" className="mt-1">
                        소진
                      </Badge>
                    )}
                  </div>
                </div>

                {result.leaveAllowance > 0 && (
                  <div className="rounded-lg border p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">연차수당 (미사용분)</span>
                      <span className="text-lg font-bold text-primary">
                        {formatKRW(result.leaveAllowance)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      통상일급 x 잔여 연차 {result.remainingLeave}일
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 연차 기준 안내 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">연차 산정 기준</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">1년 미만:</span>{' '}
                  1개월 개근 시 1일 (최대 11일)
                </p>
                <p>
                  <span className="font-medium text-foreground">1년 ~ 3년 미만:</span>{' '}
                  15일
                </p>
                <p>
                  <span className="font-medium text-foreground">3년 이상:</span>{' '}
                  15일 + 매 2년마다 1일 추가 (최대 25일)
                </p>
              </div>
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            * 근로기준법 제60조에 따른 계산이며, 회사 내규에 따라 실제 연차와 다를 수 있습니다.
          </p>
        </div>
      )}
    </ToolLayout>
  )
}

/** 통계 숫자 박스 */
function StatBox({
  label,
  value,
  unit,
}: {
  label: string
  value: string | number
  unit: string
}) {
  return (
    <div className="rounded-lg bg-muted p-3 text-center">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className="text-xl font-bold">
        {value}
        <span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>
      </p>
    </div>
  )
}
