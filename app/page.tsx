'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  FileText, Languages, Camera, DollarSign, Calendar,
  Briefcase, Shield, GraduationCap, Stamp, FolderOpen,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { TOOLS } from '@/lib/constants'
import { getSettings } from '@/lib/storage'
import type { ToolInfo } from '@/types'

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  FileText,
  Languages,
  Camera,
  DollarSign,
  Calendar,
  Briefcase,
  Shield,
  GraduationCap,
  Stamp,
  FolderOpen,
}

export default function HomePage() {
  const [recentTools, setRecentTools] = useState<ToolInfo[]>([])

  useEffect(() => {
    const settings = getSettings()
    if (settings.recentTools.length > 0) {
      const recent = settings.recentTools
        .map((id) => TOOLS.find((t) => t.id === id))
        .filter((t): t is ToolInfo => t !== undefined)
      setRecentTools(recent)
    }
  }, [])

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">취업 준비 도구 모음</h1>
        <p className="mt-2 text-muted-foreground">
          필요한 도구를 선택하세요
        </p>
      </div>

      {/* Recent tools */}
      {recentTools.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-semibold">최근 사용</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {recentTools.map((tool) => {
              const Icon = ICON_MAP[tool.icon]
              return (
                <Link key={tool.id} href={tool.path}>
                  <Card className="h-full transition-colors hover:bg-accent cursor-pointer">
                    <CardHeader className="flex flex-row items-center gap-3 p-4">
                      {Icon && (
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: tool.color + '20', color: tool.color }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                      )}
                      <CardTitle className="text-sm">{tool.name}</CardTitle>
                    </CardHeader>
                  </Card>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* All tools grid */}
      <section>
        <h2 className="mb-4 text-lg font-semibold">전체 도구</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => {
            const Icon = ICON_MAP[tool.icon]
            return (
              <Link key={tool.id} href={tool.path}>
                <Card className="h-full transition-colors hover:bg-accent cursor-pointer">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      {Icon && (
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: tool.color + '20', color: tool.color }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                      )}
                      <CardTitle className="text-base">{tool.name}</CardTitle>
                    </div>
                    <CardDescription className="mt-2">
                      {tool.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
