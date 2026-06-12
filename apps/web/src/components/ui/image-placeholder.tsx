import { ImageIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

/**
 * Art-direction slot. Marks exactly where a sourced image asset belongs and
 * what it should be — swap the inner markup for an <Image> when the asset
 * arrives. Renders as a quiet, labeled dashed frame so designers can spot
 * every missing asset at a glance.
 */
export const ImagePlaceholder = ({ description, className }: { description: string; className?: string }) => (
  <div
    role="img"
    aria-label={description}
    title={`Image asset needed: ${description}`}
    className={cn('flex items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-dashed border-line/25 bg-pane/[0.04] p-1 text-center', className)}
  >
    <ImageIcon size={11} className="shrink-0 text-ink-dim/50" />
    <span className="text-[8px] leading-tight text-ink-dim/60">{description}</span>
  </div>
)
