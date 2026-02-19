import type { Settings } from '@/types'

const STORAGE_KEY = 'jobtools_settings'

const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  recentTools: [],
}

export function getSettings(): Settings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(partial: Partial<Settings>): void {
  if (typeof window === 'undefined') return

  const current = getSettings()
  const merged = { ...current, ...partial }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
}

export function addRecentTool(toolId: string): void {
  if (typeof window === 'undefined') return

  const settings = getSettings()
  const filtered = settings.recentTools.filter((id) => id !== toolId)
  settings.recentTools = [toolId, ...filtered].slice(0, 5)
  saveSettings({ recentTools: settings.recentTools })
}
