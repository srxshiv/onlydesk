'use client'

import type { BlueprintOutput } from '../handlers/architect'

/** The committed plan's client-side ledger — drives the renewal pulse. */
export type ActivePlan = {
  blueprint: BlueprintOutput
  committedAt: string // YYYY-MM-DD
  endsOn: string // YYYY-MM-DD
  phase: number
}

const KEY = 'onlydesk:architect:plan'

export const loadPlan = (): ActivePlan | null => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as ActivePlan) : null
  } catch {
    return null
  }
}

export const savePlan = (plan: ActivePlan): void => localStorage.setItem(KEY, JSON.stringify(plan))
export const clearPlan = (): void => localStorage.removeItem(KEY)

export const isoDatePlus = (days: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/** True once the committed cycle has run its course — time for the retro. */
export const cycleExpired = (plan: ActivePlan): boolean => new Date().toISOString().slice(0, 10) > plan.endsOn
