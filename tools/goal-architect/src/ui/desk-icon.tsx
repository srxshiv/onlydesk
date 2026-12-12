'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { DraftingCompass } from 'lucide-react'
import { type ToolDeskIconProps } from '@onlydesk/tool-ui-kit'
import { cycleExpired, loadPlan, type ActivePlan } from './plan-store'

/**
 * Desk widget — shows the active phase and days remaining. When the cycle
 * expires it PULSES, demanding the retrospective before the next phase.
 */
export const ToolDeskIcon = (_props: ToolDeskIconProps) => {
  const [plan, setPlan] = useState<ActivePlan | null>(null)
  useEffect(() => setPlan(loadPlan()), [])

  if (!plan) {
    return (
      <p className="m-auto flex h-full items-center justify-center px-2 text-center text-[11px] italic text-ink-dim/60">
        No commission on the table. Bring the architect a goal.
      </p>
    )
  }

  const expired = cycleExpired(plan)
  const daysLeft = Math.max(0, Math.ceil((new Date(plan.endsOn).getTime() - Date.now()) / 86_400_000))

  return (
    <div className="relative flex h-full flex-col">
      {expired && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-x-3.5 -top-[13px] h-[2px] rounded-full"
          style={{ background: 'linear-gradient(90deg, transparent, hsl(var(--accent)), transparent)', boxShadow: '0 0 14px hsl(var(--accent) / 0.9)' }}
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <p className="engraved !text-[9px] flex items-center gap-1">
        <DraftingCompass size={9} className="text-accent" /> {plan.blueprint.phaseTitle}
      </p>
      <p className="mt-1 line-clamp-2 font-display text-[13px] leading-snug text-ink">“{plan.blueprint.goal}”</p>
      <p className="mt-auto pt-1.5 text-[10px] text-ink-dim/70">
        {expired ? '⟁ Cycle complete — retrospective due. Double-click.' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left in phase ${plan.phase}`}
      </p>
    </div>
  )
}
