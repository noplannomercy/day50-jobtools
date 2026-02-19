'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Camera, Upload, Download, RotateCcw, Crop } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ToolLayout } from '@/components/layout/ToolLayout'
import { addRecentTool } from '@/lib/storage/settings'
import { addHistory } from '@/lib/storage/history'
import {
  PHOTO_PRESETS,
  cmToPx,
  cropAndResize,
  downloadBlob,
  type PhotoPreset,
  type CropArea,
} from '@/lib/utils/photo'

type OutputFormat = 'image/jpeg' | 'image/png'
type DpiOption = 300 | 600

export default function PhotoResizerPage() {
  // Image state
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null)

  // Settings state
  const [preset, setPreset] = useState<PhotoPreset>('resume')
  const [customWidthCm, setCustomWidthCm] = useState('3')
  const [customHeightCm, setCustomHeightCm] = useState('4')
  const [dpi, setDpi] = useState<DpiOption>(300)
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('image/jpeg')

  // Crop state
  const [cropBox, setCropBox] = useState<CropArea | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null)

  // Result state
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  // Drag & drop state
  const [isDragOver, setIsDragOver] = useState(false)

  // Refs
  const imageRef = useRef<HTMLImageElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    addRecentTool('photo-resizer')
  }, [])

  // Clean up object URLs on unmount or when replaced
  useEffect(() => {
    return () => {
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl)
      }
    }
  }, [resultUrl])

  const currentWidthCm = useMemo(() => {
    if (preset === 'custom') return parseFloat(customWidthCm) || 0
    const found = PHOTO_PRESETS.find((p) => p.id === preset)
    return found ? found.widthCm : 0
  }, [preset, customWidthCm])

  const currentHeightCm = useMemo(() => {
    if (preset === 'custom') return parseFloat(customHeightCm) || 0
    const found = PHOTO_PRESETS.find((p) => p.id === preset)
    return found ? found.heightCm : 0
  }, [preset, customHeightCm])

  const targetPx = useMemo(() => ({
    width: cmToPx(currentWidthCm, dpi),
    height: cmToPx(currentHeightCm, dpi),
  }), [currentWidthCm, currentHeightCm, dpi])

  const shareText = useMemo(() => {
    if (!resultBlob) return undefined
    const presetName = preset === 'custom'
      ? '커스텀'
      : PHOTO_PRESETS.find((p) => p.id === preset)?.name ?? preset
    return [
      '[증명사진 크기조정 결과]',
      `프리셋: ${presetName}`,
      `크기: ${currentWidthCm}cm x ${currentHeightCm}cm`,
      `해상도: ${dpi} DPI`,
      `출력: ${targetPx.width} x ${targetPx.height} px`,
      `포맷: ${outputFormat === 'image/jpeg' ? 'JPG' : 'PNG'}`,
    ].join('\n')
  }, [resultBlob, preset, currentWidthCm, currentHeightCm, dpi, targetPx, outputFormat])

  // --- File handling ---

  const loadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const src = e.target?.result as string
      setImageSrc(src)
      setCropBox(null)
      setResultBlob(null)
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl)
        setResultUrl(null)
      }
    }
    reader.readAsDataURL(file)
  }, [resultUrl])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadImage(file)
  }, [loadImage])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) loadImage(file)
  }, [loadImage])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  // --- Image loaded callback ---

  const handleImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    imageRef.current = img
    setImageSize({ width: img.naturalWidth, height: img.naturalHeight })
  }, [])

  // --- Crop interaction ---

  const getRelativePosition = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return null
    const rect = containerRef.current.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    }
  }, [])

  const handleCropStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    const pos = getRelativePosition(e)
    if (!pos) return
    setIsDragging(true)
    setDragStart(pos)
    setCropBox({ x: pos.x, y: pos.y, width: 0, height: 0 })
  }, [getRelativePosition])

  const handleCropMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !dragStart) return
    e.preventDefault()
    const pos = getRelativePosition(e)
    if (!pos) return

    const x = Math.min(dragStart.x, pos.x)
    const y = Math.min(dragStart.y, pos.y)
    const width = Math.abs(pos.x - dragStart.x)
    const height = Math.abs(pos.y - dragStart.y)

    setCropBox({ x, y, width, height })
  }, [isDragging, dragStart, getRelativePosition])

  const handleCropEnd = useCallback(() => {
    setIsDragging(false)
    setDragStart(null)
    // Discard crops that are too small (accidental clicks)
    setCropBox((prev) => {
      if (!prev || prev.width < 0.01 || prev.height < 0.01) return null
      return prev
    })
  }, [])

  // --- Canvas rendering ---

  const handleConvert = useCallback(async () => {
    if (!imageRef.current || currentWidthCm <= 0 || currentHeightCm <= 0) return

    setIsProcessing(true)
    try {
      // If no crop, use the entire image
      const crop: CropArea = cropBox ?? { x: 0, y: 0, width: 1, height: 1 }

      const blob = await cropAndResize(
        imageRef.current,
        crop,
        targetPx.width,
        targetPx.height,
        outputFormat
      )

      // Revoke previous result URL
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl)
      }

      setResultBlob(blob)
      setResultUrl(URL.createObjectURL(blob))

      // Save to history
      const presetName = preset === 'custom'
        ? '커스텀'
        : PHOTO_PRESETS.find((p) => p.id === preset)?.name ?? preset
      addHistory(
        'photo-resizer',
        {
          preset: presetName,
          widthCm: currentWidthCm,
          heightCm: currentHeightCm,
          dpi,
        },
        {
          outputWidth: targetPx.width,
          outputHeight: targetPx.height,
          format: outputFormat === 'image/jpeg' ? 'JPG' : 'PNG',
          fileSize: `${(blob.size / 1024).toFixed(1)} KB`,
        }
      )
    } catch {
      // Error during conversion is silently handled — user sees no result
    } finally {
      setIsProcessing(false)
    }
  }, [cropBox, currentWidthCm, currentHeightCm, dpi, outputFormat, targetPx, preset, resultUrl])

  // --- Download ---

  const handleDownload = useCallback(() => {
    if (!resultBlob) return
    const ext = outputFormat === 'image/jpeg' ? 'jpg' : 'png'
    const presetLabel = preset === 'custom' ? 'custom' : preset
    const filename = `photo_${presetLabel}_${Date.now()}.${ext}`
    downloadBlob(resultBlob, filename)
  }, [resultBlob, outputFormat, preset])

  // --- Reset ---

  const handleReset = useCallback(() => {
    setImageSrc(null)
    setImageSize(null)
    setCropBox(null)
    setResultBlob(null)
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl)
      setResultUrl(null)
    }
    setPreset('resume')
    setCustomWidthCm('3')
    setCustomHeightCm('4')
    setDpi(300)
    setOutputFormat('image/jpeg')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [resultUrl])

  return (
    <ToolLayout
      toolId="photo-resizer"
      title="증명사진 크기조정"
      shareText={shareText}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: '#EC489920', color: '#EC4899' }}
          >
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">증명사진 크기조정</h1>
            <p className="text-sm text-muted-foreground">
              여권, 이력서, 비자용 증명사진 크롭 및 크기 조정
            </p>
          </div>
        </div>

        {/* File upload area */}
        {!imageSrc && (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed p-12 cursor-pointer transition-colors ${
              isDragOver
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-muted-foreground/50'
            }`}
          >
            <Upload className="h-10 w-10 text-muted-foreground" />
            <div className="text-center">
              <p className="text-sm font-medium">이미지를 드래그하거나 클릭하여 업로드</p>
              <p className="mt-1 text-xs text-muted-foreground">JPG, PNG 형식 지원</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        )}

        {/* Main workspace (visible after image upload) */}
        {imageSrc && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left: Image preview with crop overlay */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">원본 이미지</h2>
                <div className="flex items-center gap-2">
                  {imageSize && (
                    <Badge variant="secondary">
                      {imageSize.width} x {imageSize.height} px
                    </Badge>
                  )}
                  {cropBox && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCropBox(null)}
                    >
                      <Crop className="mr-1 h-3 w-3" />
                      크롭 해제
                    </Button>
                  )}
                </div>
              </div>

              {/* Image container with crop interaction */}
              <div
                ref={containerRef}
                className="relative inline-block w-full overflow-hidden rounded-lg border bg-muted/30 select-none"
                onMouseDown={handleCropStart}
                onMouseMove={handleCropMove}
                onMouseUp={handleCropEnd}
                onMouseLeave={handleCropEnd}
                onTouchStart={handleCropStart}
                onTouchMove={handleCropMove}
                onTouchEnd={handleCropEnd}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt="원본 이미지"
                  onLoad={handleImageLoad}
                  className="block w-full h-auto"
                  draggable={false}
                />

                {/* Crop overlay */}
                {cropBox && cropBox.width > 0 && cropBox.height > 0 && (
                  <>
                    {/* Dark overlay for outside crop area */}
                    <div className="absolute inset-0 pointer-events-none">
                      {/* Top */}
                      <div
                        className="absolute left-0 right-0 top-0 bg-black/50"
                        style={{ height: `${cropBox.y * 100}%` }}
                      />
                      {/* Bottom */}
                      <div
                        className="absolute left-0 right-0 bottom-0 bg-black/50"
                        style={{ height: `${(1 - cropBox.y - cropBox.height) * 100}%` }}
                      />
                      {/* Left */}
                      <div
                        className="absolute left-0 bg-black/50"
                        style={{
                          top: `${cropBox.y * 100}%`,
                          height: `${cropBox.height * 100}%`,
                          width: `${cropBox.x * 100}%`,
                        }}
                      />
                      {/* Right */}
                      <div
                        className="absolute right-0 bg-black/50"
                        style={{
                          top: `${cropBox.y * 100}%`,
                          height: `${cropBox.height * 100}%`,
                          width: `${(1 - cropBox.x - cropBox.width) * 100}%`,
                        }}
                      />
                    </div>

                    {/* Crop border */}
                    <div
                      className="absolute border-2 border-dashed border-white pointer-events-none"
                      style={{
                        left: `${cropBox.x * 100}%`,
                        top: `${cropBox.y * 100}%`,
                        width: `${cropBox.width * 100}%`,
                        height: `${cropBox.height * 100}%`,
                      }}
                    />
                  </>
                )}

                {/* Instruction overlay when no crop is set */}
                {!cropBox && !isDragging && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="rounded-md bg-black/60 px-3 py-1.5 text-xs text-white">
                      드래그하여 크롭 영역 지정 (선택사항)
                    </span>
                  </div>
                )}
              </div>

              {/* Re-upload button */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  다른 이미지
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  초기화
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Right: Settings panel */}
            <div className="space-y-6">
              {/* Preset selection */}
              <Card>
                <CardContent className="p-4 space-y-4">
                  <h3 className="text-sm font-semibold">프리셋 선택</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {PHOTO_PRESETS.map((p) => (
                      <Button
                        key={p.id}
                        variant={preset === p.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setPreset(p.id)}
                        className="w-full"
                      >
                        {p.name}
                        <span className="ml-1 text-xs opacity-70">
                          {p.widthCm}x{p.heightCm}
                        </span>
                      </Button>
                    ))}
                    <Button
                      variant={preset === 'custom' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPreset('custom')}
                      className="w-full"
                    >
                      커스텀
                    </Button>
                  </div>

                  {/* Custom size inputs */}
                  {preset === 'custom' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-muted-foreground">가로 (cm)</label>
                        <Input
                          type="number"
                          min={0.1}
                          step={0.1}
                          value={customWidthCm}
                          onChange={(e) => setCustomWidthCm(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">세로 (cm)</label>
                        <Input
                          type="number"
                          min={0.1}
                          step={0.1}
                          value={customHeightCm}
                          onChange={(e) => setCustomHeightCm(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* DPI selection */}
              <Card>
                <CardContent className="p-4 space-y-3">
                  <h3 className="text-sm font-semibold">해상도 (DPI)</h3>
                  <div className="flex gap-2">
                    <Button
                      variant={dpi === 300 ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDpi(300)}
                      className="flex-1"
                    >
                      300 DPI
                    </Button>
                    <Button
                      variant={dpi === 600 ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDpi(600)}
                      className="flex-1"
                    >
                      600 DPI
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Output format */}
              <Card>
                <CardContent className="p-4 space-y-3">
                  <h3 className="text-sm font-semibold">출력 포맷</h3>
                  <div className="flex gap-2">
                    <Button
                      variant={outputFormat === 'image/jpeg' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setOutputFormat('image/jpeg')}
                      className="flex-1"
                    >
                      JPG
                    </Button>
                    <Button
                      variant={outputFormat === 'image/png' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setOutputFormat('image/png')}
                      className="flex-1"
                    >
                      PNG
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Output size info */}
              <Card>
                <CardContent className="p-4 space-y-2">
                  <h3 className="text-sm font-semibold">출력 크기</h3>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>{currentWidthCm} cm x {currentHeightCm} cm</p>
                    <p>{targetPx.width} x {targetPx.height} px</p>
                  </div>
                </CardContent>
              </Card>

              {/* Convert button */}
              <Button
                onClick={handleConvert}
                disabled={isProcessing || currentWidthCm <= 0 || currentHeightCm <= 0}
                className="w-full"
              >
                {isProcessing ? '변환 중...' : '변환하기'}
              </Button>
            </div>
          </div>
        )}

        {/* Result section */}
        {resultUrl && resultBlob && (
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">변환 결과</h3>
                <Badge variant="secondary">
                  {(resultBlob.size / 1024).toFixed(1)} KB
                </Badge>
              </div>
              <div className="flex justify-center rounded-lg border bg-muted/30 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultUrl}
                  alt="변환 결과"
                  className="max-h-64 object-contain"
                />
              </div>
              <Button onClick={handleDownload} className="w-full">
                <Download className="mr-2 h-4 w-4" />
                다운로드 ({outputFormat === 'image/jpeg' ? 'JPG' : 'PNG'})
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </ToolLayout>
  )
}
