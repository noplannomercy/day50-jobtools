'use client'

import { useState, useEffect, useCallback } from 'react'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { addRecentTool } from '@/lib/storage'
import {
  TEMPLATES,
  CATEGORY_LABELS,
  getFavorites,
  toggleFavorite,
  type TemplateInfo,
  type TemplateCategory,
} from '@/lib/utils/templates'
import { Download, Star, Eye } from 'lucide-react'

const TOOL_ID = 'templates'

export default function TemplatesPage() {
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites())
  const [previewTemplate, setPreviewTemplate] = useState<TemplateInfo | null>(null)
  const [activeTab, setActiveTab] = useState<'all' | TemplateCategory>('all')

  useEffect(() => {
    addRecentTool(TOOL_ID)
  }, [])

  const handleToggleFavorite = useCallback((id: string) => {
    const updated = toggleFavorite(id)
    setFavorites(updated)
  }, [])

  const filteredTemplates =
    activeTab === 'all'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === activeTab)

  return (
    <ToolLayout title="문서서식 자료" toolId={TOOL_ID}>
      {/* 카테고리 필터 */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'all' | TemplateCategory)}
      >
        <TabsList className="w-full">
          <TabsTrigger value="all" className="flex-1">
            전체 ({TEMPLATES.length})
          </TabsTrigger>
          <TabsTrigger value="resume" className="flex-1">
            이력서
          </TabsTrigger>
          <TabsTrigger value="cover-letter" className="flex-1">
            자기소개서
          </TabsTrigger>
          <TabsTrigger value="career" className="flex-1">
            경력기술서
          </TabsTrigger>
        </TabsList>

        {/* 모든 탭에서 동일한 필터링 방식 사용 */}
        {['all', 'resume', 'cover-letter', 'career'].map((tab) => (
          <TabsContent key={tab} value={tab}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
              {filteredTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  isFavorite={favorites.includes(template.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onPreview={setPreviewTemplate}
                />
              ))}
            </div>
            {filteredTemplates.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                해당 카테고리의 서식이 없습니다.
              </p>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* 미리보기 Dialog */}
      <Dialog
        open={previewTemplate !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewTemplate(null)
        }}
      >
        {previewTemplate && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{previewTemplate.title}</DialogTitle>
              <DialogDescription>{previewTemplate.description}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">
                  {CATEGORY_LABELS[previewTemplate.category]}
                </Badge>
                <Badge variant="outline">
                  {previewTemplate.fileType.toUpperCase()}
                </Badge>
              </div>
              {previewTemplate.previewText && (
                <div className="rounded-lg bg-muted p-4">
                  <p className="text-sm font-medium mb-2">미리보기</p>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">
                    {previewTemplate.previewText}
                  </p>
                </div>
              )}
              <div className="flex gap-2">
                <a
                  href={`/templates/${previewTemplate.fileName}`}
                  download
                  className="flex-1"
                >
                  <Button className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    다운로드
                  </Button>
                </a>
                <Button
                  variant="outline"
                  onClick={() => handleToggleFavorite(previewTemplate.id)}
                >
                  <Star
                    className={`h-4 w-4 ${
                      favorites.includes(previewTemplate.id)
                        ? 'fill-yellow-400 text-yellow-400'
                        : ''
                    }`}
                  />
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </ToolLayout>
  )
}

/** 개별 서식 카드 */
function TemplateCard({
  template,
  isFavorite,
  onToggleFavorite,
  onPreview,
}: {
  template: TemplateInfo
  isFavorite: boolean
  onToggleFavorite: (id: string) => void
  onPreview: (template: TemplateInfo) => void
}) {
  return (
    <Card className="relative">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-medium text-sm leading-tight">{template.title}</h3>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 h-8 w-8"
            onClick={() => onToggleFavorite(template.id)}
          >
            <Star
              className={`h-4 w-4 ${
                isFavorite ? 'fill-yellow-400 text-yellow-400' : ''
              }`}
            />
          </Button>
        </div>

        <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
          {template.description}
        </p>

        <div className="flex items-center gap-2 mb-3">
          <Badge variant="secondary" className="text-xs">
            {CATEGORY_LABELS[template.category]}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {template.fileType.toUpperCase()}
          </Badge>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onPreview(template)}
          >
            <Eye className="mr-1 h-3 w-3" />
            미리보기
          </Button>
          <a href={`/templates/${template.fileName}`} download className="flex-1">
            <Button variant="outline" size="sm" className="w-full">
              <Download className="mr-1 h-3 w-3" />
              다운로드
            </Button>
          </a>
        </div>
      </CardContent>
    </Card>
  )
}
