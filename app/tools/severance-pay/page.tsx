'use client'

import { useState, useEffect } from 'react'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Plus, Trash2 } from 'lucide-react'
import { addRecentTool, addHistory } from '@/lib/storage'
import { calculateSeverance, type SeveranceCalculation } from '@/lib/utils/severance'
import { formatKRW, getYearsMonthsDays } from '@/lib/utils/format'

const TOOL_ID = 'severance-pay'

interface SettlementRow {
  id: string
  date: string
  amount: string
}

function formatShareText(result: SeveranceCalculation, joinDate: string, leaveDate: string): string {
  const period = getYearsMonthsDays(joinDate, leaveDate)
  return [
    '[퇴직금계산기 결과]',
    `입사일: ${joinDate}`,
    `퇴사일: ${leaveDate}`,
    `재직기간: ${period.years}년 ${period.months}개월 ${period.days}일 (${result.workingDays}일)`,
    `3개월 평균임금: ${formatKRW(result.averageMonthlyWage)}`,
    '',
    '--- 계산 결과 ---',
    `퇴직금: ${formatKRW(result.severancePay)}`,
    `퇴직소득세: ${formatKRW(result.retirementIncomeTax)}`,
    `지방소득세: ${formatKRW(result.localTax)}`,
    `실수령 퇴직금: ${formatKRW(result.netSeverance)}`,
  ].join('\n')
}

export default function SeverancePayPage() {
  const [joinDate, setJoinDate] = useState('')
  const [leaveDate, setLeaveDate] = useState('')
  const [avgWage, setAvgWage] = useState('')
  const [settlements, setSettlements] = useState<SettlementRow[]>([])
  const [result, setResult] = useState<SeveranceCalculation | null>(null)

  useEffect(() => {
    addRecentTool(TOOL_ID)
  }, [])

  const addSettlementRow = () => {
    setSettlements((prev) => [
      ...prev,
      { id: Date.now().toString(), date: '', amount: '' },
    ])
  }

  const removeSettlementRow = (id: string) => {
    setSettlements((prev) => prev.filter((row) => row.id !== id))
  }

  const updateSettlement = (id: string, field: 'date' | 'amount', value: string) => {
    setSettlements((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, [field]: field === 'amount' ? value.replace(/[^0-9]/g, '') : value }
          : row,
      ),
    )
  }

  const handleCalculate = () => {
    if (!joinDate || !leaveDate) return

    const wage = parseInt(avgWage.replace(/,/g, ''), 10)
    if (isNaN(wage) || wage <= 0) return

    const join = new Date(joinDate)
    const leave = new Date(leaveDate)
    if (isNaN(join.getTime()) || isNaN(leave.getTime())) return
    if (leave <= join) return

    const totalPreviousSettlements = settlements.reduce((sum, row) => {
      const amount = parseInt(row.amount, 10)
      return sum + (isNaN(amount) ? 0 : amount)
    }, 0)

    const calc = calculateSeverance(join, leave, wage, totalPreviousSettlements)
    setResult(calc)

    addHistory(
      TOOL_ID,
      { joinDate, leaveDate, avgMonthlyWage: wage, previousSettlements: totalPreviousSettlements },
      { severancePay: calc.severancePay, netSeverance: calc.netSeverance },
    )
  }

  const shareText = result ? formatShareText(result, joinDate, leaveDate) : undefined

  const period = result ? getYearsMonthsDays(joinDate, leaveDate) : null

  return (
    <ToolLayout title="퇴직금계산기" toolId={TOOL_ID} shareText={shareText}>
      {/* 입력 영역 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">퇴직 정보 입력</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <label htmlFor="leaveDate" className="block text-sm font-medium mb-1">
                퇴사일
              </label>
              <Input
                id="leaveDate"
                type="date"
                value={leaveDate}
                onChange={(e) => setLeaveDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="avgWage" className="block text-sm font-medium mb-1">
              퇴직 전 3개월 평균임금 (월, 원)
            </label>
            <Input
              id="avgWage"
              type="text"
              inputMode="numeric"
              placeholder="예: 3500000"
              value={avgWage}
              onChange={(e) => setAvgWage(e.target.value.replace(/[^0-9]/g, ''))}
            />
            {avgWage && (
              <p className="mt-1 text-xs text-muted-foreground">
                {formatKRW(parseInt(avgWage, 10) || 0)}
              </p>
            )}
          </div>

          {/* 중간정산 이력 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">중간정산 이력 (선택)</label>
              <Button variant="outline" size="sm" onClick={addSettlementRow}>
                <Plus className="mr-1 h-4 w-4" />
                추가
              </Button>
            </div>
            {settlements.length > 0 && (
              <div className="space-y-2">
                {settlements.map((row) => (
                  <div key={row.id} className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={row.date}
                      onChange={(e) => updateSettlement(row.id, 'date', e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="정산 금액 (원)"
                      value={row.amount}
                      onChange={(e) => updateSettlement(row.id, 'amount', e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSettlementRow(row.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleCalculate} className="w-full">
            계산하기
          </Button>
        </CardContent>
      </Card>

      {/* 결과 영역 */}
      {result && period && (
        <div className="mt-6 space-y-6">
          {/* 실수령 퇴직금 요약 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">실수령 퇴직금</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg bg-primary/10 p-6 text-center mb-4">
                <p className="text-sm text-muted-foreground mb-1">실수령 퇴직금</p>
                <p className="text-3xl font-bold text-primary">
                  {formatKRW(result.netSeverance)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">재직기간</p>
                  <p className="text-lg font-semibold">
                    {period.years}년 {period.months}개월 {period.days}일
                  </p>
                  <p className="text-xs text-muted-foreground">{result.workingDays}일</p>
                </div>
                <div className="rounded-lg bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">퇴직금 (세전)</p>
                  <p className="text-lg font-semibold">{formatKRW(result.severancePay)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 세금 상세 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">세금 내역</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <ResultRow label="3개월 평균임금" value={formatKRW(result.averageMonthlyWage)} />
                <ResultRow label="퇴직금 (세전)" value={formatKRW(result.severancePay)} />

                <div className="border-t pt-3 space-y-2">
                  <p className="text-sm font-medium">공제 내역</p>
                  <ResultRow
                    label="퇴직소득세"
                    value={formatKRW(result.retirementIncomeTax)}
                  />
                  <ResultRow
                    label="지방소득세 (퇴직소득세 x 10%)"
                    value={formatKRW(result.localTax)}
                  />
                </div>

                <div className="border-t pt-3 flex justify-between text-sm font-semibold">
                  <span>총 공제액</span>
                  <span className="text-destructive">
                    {formatKRW(result.retirementIncomeTax + result.localTax)}
                  </span>
                </div>

                <div className="border-t pt-3 flex justify-between text-sm font-semibold">
                  <span>실수령 퇴직금</span>
                  <span className="text-primary">{formatKRW(result.netSeverance)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            * 2025년 기준 퇴직소득세율 적용. 실제 수령액과 차이가 있을 수 있습니다.
          </p>
        </div>
      )}
    </ToolLayout>
  )
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}
