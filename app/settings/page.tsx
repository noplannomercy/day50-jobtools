'use client'

import { useState } from 'react'
import { useTheme } from 'next-themes'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { TOOLS } from '@/lib/constants'
import { clearHistoryByTool, clearAllHistory } from '@/lib/storage'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const [clearedTools, setClearedTools] = useState<Set<string>>(new Set())
  const [allCleared, setAllCleared] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleClearTool = (toolId: string) => {
    clearHistoryByTool(toolId)
    setClearedTools((prev) => new Set(prev).add(toolId))
  }

  const handleClearAll = () => {
    clearAllHistory()
    setAllCleared(true)
    setDialogOpen(false)
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight mb-6">설정</h1>

      {/* Theme selection */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">테마</h2>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">테마 선택</span>
          <Select value={theme} onValueChange={setTheme}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="테마 선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="light">라이트</SelectItem>
              <SelectItem value="dark">다크</SelectItem>
              <SelectItem value="system">시스템</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      <Separator className="my-6" />

      {/* Per-tool history clear */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-3">도구별 이력 초기화</h2>
        <div className="space-y-2">
          {TOOLS.map((tool) => (
            <div
              key={tool.id}
              className="flex items-center justify-between rounded-lg border p-3"
            >
              <span className="text-sm">{tool.name}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleClearTool(tool.id)}
                disabled={clearedTools.has(tool.id) || allCleared}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {clearedTools.has(tool.id) || allCleared ? '초기화됨' : '초기화'}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <Separator className="my-6" />

      {/* Clear all history */}
      <section>
        <h2 className="text-lg font-semibold mb-3">전체 이력 초기화</h2>
        <p className="text-sm text-muted-foreground mb-4">
          모든 도구의 계산 이력을 삭제합니다. 이 작업은 되돌릴 수 없습니다.
        </p>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" disabled={allCleared}>
              {allCleared ? '전체 초기화됨' : '전체 이력 초기화'}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>전체 이력 초기화</DialogTitle>
              <DialogDescription>
                모든 도구의 계산 이력이 영구적으로 삭제됩니다. 계속하시겠습니까?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                취소
              </Button>
              <Button variant="destructive" onClick={handleClearAll}>
                삭제
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </div>
  )
}
