import type { CalculationHistory } from '@/types'

const KEY_PREFIX = 'jobtools_history_'
const MAX_ENTRIES = 50

function storageKey(toolId: string): string {
  return `${KEY_PREFIX}${toolId}`
}

export function getHistoryByTool(toolId: string): CalculationHistory[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = localStorage.getItem(storageKey(toolId))
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

export function addHistory(
  toolId: string,
  input: Record<string, unknown>,
  result: Record<string, unknown>
): void {
  if (typeof window === 'undefined') return

  const entry: CalculationHistory = {
    id: Date.now().toString(),
    toolId,
    input,
    result,
    createdAt: new Date().toISOString(),
  }

  const history = getHistoryByTool(toolId)
  const updated = [entry, ...history].slice(0, MAX_ENTRIES)
  localStorage.setItem(storageKey(toolId), JSON.stringify(updated))
}

export function deleteHistoryById(id: string, toolId: string): void {
  if (typeof window === 'undefined') return

  const history = getHistoryByTool(toolId)
  const filtered = history.filter((item) => item.id !== id)
  localStorage.setItem(storageKey(toolId), JSON.stringify(filtered))
}

export function clearHistoryByTool(toolId: string): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(storageKey(toolId))
}

export function clearAllHistory(): void {
  if (typeof window === 'undefined') return

  const keysToRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith(KEY_PREFIX)) {
      keysToRemove.push(key)
    }
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key))
}
