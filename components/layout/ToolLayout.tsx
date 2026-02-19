'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronRight, Copy, Share2, History, X, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { getHistoryByTool, deleteHistoryById } from '@/lib/storage'
import { copyToClipboard, shareUrl } from '@/lib/utils/share'
import type { CalculationHistory } from '@/types'

interface ToolLayoutProps {
  title: string
  toolId: string
  shareText?: string
  children: React.ReactNode
}

export function ToolLayout({ title, toolId, shareText, children }: ToolLayoutProps) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const [history, setHistory] = useState<CalculationHistory[]>([])
  const [copySuccess, setCopySuccess] = useState(false)

  useEffect(() => {
    if (historyOpen) {
      setHistory(getHistoryByTool(toolId))
    }
  }, [historyOpen, toolId])

  const handleCopy = async () => {
    if (shareText) {
      const success = await copyToClipboard(shareText)
      if (success) {
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
      }
    }
  }

  const handleShare = async () => {
    if (shareText) {
      await shareUrl(title, shareText, window.location.href)
    }
  }

  const handleDeleteHistory = (id: string) => {
    deleteHistoryById(id, toolId)
    setHistory(getHistoryByTool(toolId))
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground transition-colors">
          홈
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">{title}</span>
      </nav>

      {/* Main content */}
      <div className="mb-6">{children}</div>

      {/* Action bar */}
      <Separator className="my-4" />
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopy}
          disabled={!shareText}
        >
          <Copy className="mr-2 h-4 w-4" />
          {copySuccess ? '복사됨' : '복사'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          disabled={!shareText}
        >
          <Share2 className="mr-2 h-4 w-4" />
          공유
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setHistoryOpen(true)}
        >
          <History className="mr-2 h-4 w-4" />
          이력
        </Button>
      </div>

      {/* History side panel overlay */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50"
          onClick={() => setHistoryOpen(false)}
        />
      )}

      {/* History side panel */}
      <div
        className={`fixed top-0 right-0 z-50 h-full w-80 bg-background border-l shadow-lg transition-transform duration-300 ${
          historyOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold">계산 이력</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setHistoryOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="overflow-y-auto h-[calc(100%-57px)] p-4">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              이력이 없습니다
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border p-3 text-sm"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString('ko-KR')}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => handleDeleteHistory(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                  <pre className="whitespace-pre-wrap text-xs text-muted-foreground">
                    {JSON.stringify(item.result, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
