'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Briefcase, Cable, ChevronRight, Heart, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react'
import type { CustomScopeDefinition } from '@onlydesk/shared-types'
import { Chip, GlassButton } from '@/components/ui/glass'
import { ImagePlaceholder } from '@/components/ui/image-placeholder'
import { DynamicForm } from './dynamic-form'
import { SchemaBuilder } from './schema-builder'
import { DailyCheckin } from './daily-checkin'
import { ToolBindings } from './tool-bindings'
import { cn } from '@/lib/cn'
import { useSession } from '@/hooks/use-auth'
import { BUILTIN_SCOPES_META, getBuiltinMeta } from '@/lib/builtin-scopes'
import { useContextSchemas, useCreateRecord, useDeleteRecord, useDeleteSchema, useScopeRecords, type AnyRecordRow } from '@/hooks/use-context'
import { asApiError } from '@/lib/errors'

type DrawerView = { kind: 'index' } | { kind: 'scope'; scope: string } | { kind: 'new' } | { kind: 'bindings' }
type FolderId = 'personal' | 'professional' | 'custom'

/**
 * The Context Store — a heavy mahogany filing drawer off the desk's right
 * edge. It doesn't glide; it rolls in on rails with real mass, bounces once,
 * and CLUNKS home (the whole desk takes a 1px hit via the onlydesk:clunk
 * event). Inside: a daily check-in, three brass-tabbed manila folders, and the
 * tool-access patch bay.
 */
export const ContextDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [view, setView] = useState<DrawerView>({ kind: 'index' })
  const me = useSession()

  const headerCopy: Record<string, { title: string; sub: string }> = {
    index: { title: 'Context Store', sub: 'The memory your tools draw from' },
    new: { title: 'New custom store', sub: 'Define fields, get a store — no migrations' },
    bindings: { title: 'Tool access', sub: 'Wire stores into tools, explicitly' },
  }
  const head =
    view.kind === 'scope'
      ? { title: getBuiltinMeta(view.scope)?.name ?? view.scope, sub: 'Hydrate this store with your data' }
      : headerCopy[view.kind]!

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} className="fixed inset-0 z-40 bg-[#0c0602]/55 backdrop-blur-[2px]" />
          <motion.aside
            initial={{ x: '104%' }}
            animate={{ x: ['104%', '-0.8%', '0%'] }}
            exit={{ x: '104%', transition: { type: 'spring', stiffness: 300, damping: 32 } }}
            transition={{ duration: 0.52, times: [0, 0.72, 1], ease: ['easeIn', 'easeOut'] }}
            onAnimationComplete={(definition) => {
              // Mahogany meets rails: rattle the desk by a pixel.
              if (Array.isArray((definition as { x?: unknown }).x)) window.dispatchEvent(new Event('onlydesk:clunk'))
            }}
            className="pane-edge fixed inset-y-0 right-0 z-50 flex w-[min(440px,100vw)] flex-col border-l border-line/[0.14] bg-[#1c1109]/85 shadow-[0_0_90px_rgba(8,4,0,0.7)] backdrop-blur-xl"
            role="dialog"
            aria-label="Context Store"
          >
            <header className="flex items-center gap-3 border-b border-line/[0.08] px-5 py-4">
              {view.kind !== 'index' ? (
                <GlassButton variant="ghost" size="icon" onClick={() => setView({ kind: 'index' })} aria-label="Back">
                  <ArrowLeft size={16} />
                </GlassButton>
              ) : (
                /* The user, pinned to the wood.
                   TODO(asset): replace placeholder with the user's photo styled as a
                   Polaroid — white border, slight sepia, pinned by a brass tack.
                   Square crop ~96px; frame and pin are already built below. */
                <span className="relative -rotate-3 rounded-[3px] border-[3px] border-[#f3ead9] bg-[#f3ead9] shadow-[0_4px_12px_rgba(8,4,0,0.5)]">
                  <ImagePlaceholder description="User photo (Polaroid crop)" className="h-9 w-9 rounded-none border-0 bg-[#2a1c10]/20" />
                  <span className="absolute -top-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#8a6a3a] bg-gradient-to-br from-[#e8c581] to-[#9c7440] shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-base text-ink">{view.kind === 'index' && me.data?.name ? `${me.data.name.split(' ')[0]}’s ${head.title}` : head.title}</h2>
                <p className="text-[11px] italic text-ink-dim">{head.sub}</p>
              </div>
              <GlassButton variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer">
                <X size={16} />
              </GlassButton>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={view.kind === 'scope' ? `scope:${view.scope}` : view.kind}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.18 }}
                >
                  {view.kind === 'index' && <IndexView onOpenScope={(scope) => setView({ kind: 'scope', scope })} onNew={() => setView({ kind: 'new' })} onBindings={() => setView({ kind: 'bindings' })} />}
                  {view.kind === 'new' && <SchemaBuilder onCreated={(key) => setView({ kind: 'scope', scope: key })} />}
                  {view.kind === 'bindings' && <ToolBindings />}
                  {view.kind === 'scope' && <ScopeView scope={view.scope} onDeleted={() => setView({ kind: 'index' })} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/* ===== Index: check-in, the manila folders, patch bay ===== */

const FOLDERS: { id: FolderId; name: string; icon: typeof Heart }[] = [
  { id: 'personal', name: 'Personal', icon: Heart },
  { id: 'professional', name: 'Professional', icon: Briefcase },
  { id: 'custom', name: 'Custom', icon: Sparkles },
]

const IndexView = ({ onOpenScope, onNew, onBindings }: { onOpenScope: (scope: string) => void; onNew: () => void; onBindings: () => void }) => {
  const [folder, setFolder] = useState<FolderId>('personal')
  const schemas = useContextSchemas()

  return (
    <div className="space-y-5">
      <DailyCheckin />

      {/* The filing folders — brass-tabbed manila, flipping forward */}
      <section>
        <div className="flex items-end gap-1 px-1">
          {FOLDERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFolder(f.id)}
              className={cn(
                'relative flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 pb-1.5 pt-2 text-[11px] font-medium uppercase tracking-wider transition-colors',
                folder === f.id
                  ? 'z-10 border-line/[0.18] bg-[#2a1d10] text-ink shadow-[0_-2px_12px_rgba(8,4,0,0.3)]'
                  : 'translate-y-[3px] border-line/[0.08] bg-pane/[0.03] text-ink-dim/70 hover:text-ink-dim',
              )}
              style={{ clipPath: 'polygon(7% 0, 93% 0, 100% 100%, 0 100%)' }}
            >
              <f.icon size={10} className={folder === f.id ? 'text-accent' : ''} />
              {f.name}
              {/* the brass tab rivet */}
              {folder === f.id && <span className="absolute right-1.5 top-1 h-1 w-1 rounded-full bg-accent/70 shadow-[0_0_4px_hsl(var(--accent)/0.6)]" />}
            </button>
          ))}
        </div>

        {/* Folder contents flip forward like paper coming out of the cabinet */}
        <div style={{ perspective: 900 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={folder}
              initial={{ rotateX: -14, y: -6, opacity: 0 }}
              animate={{ rotateX: 0, y: 0, opacity: 1 }}
              exit={{ rotateX: 8, y: 4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              style={{ transformOrigin: 'top center' }}
              className="rounded-b-2xl rounded-tr-2xl border border-line/[0.12] bg-[#241709]/70 p-2"
            >
              {folder !== 'custom' ? (
                <div className="space-y-0.5">
                  {BUILTIN_SCOPES_META.filter((s) => s.pillar === folder).map((s) => (
                    <ScopeRow key={s.id} name={s.name} description={s.description} onClick={() => onOpenScope(s.id)} />
                  ))}
                </div>
              ) : (
                <div className="space-y-0.5">
                  <div className="flex justify-end px-2 pt-1">
                    <button onClick={onNew} className="flex items-center gap-1 text-[11px] font-medium text-accent transition-colors hover:brightness-125">
                      <Plus size={12} /> Create custom store
                    </button>
                  </div>
                  {schemas.isLoading && (
                    <div className="flex justify-center py-5 text-ink-dim">
                      <Loader2 size={16} className="animate-spin" />
                    </div>
                  )}
                  {schemas.isError && <ErrorNote error={schemas.error} />}
                  {schemas.data?.length === 0 && (
                    <button onClick={onNew} className="w-full rounded-xl border border-dashed border-line/20 px-4 py-5 text-center text-xs text-ink-dim transition-colors hover:border-accent/40 hover:text-ink">
                      An empty folder. Very organized of you. Book log, crypto bag, mood diary — define it and it exists.
                    </button>
                  )}
                  {(schemas.data ?? []).map((s: CustomScopeDefinition) => (
                    <ScopeRow key={s.id} name={s.name} description={s.description ?? `${s.fields.length} field${s.fields.length === 1 ? '' : 's'}`} custom onClick={() => onOpenScope(s.key)} />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section>
        <button onClick={onBindings} className="pane-edge group flex w-full items-center gap-3 rounded-2xl border border-line/10 bg-pane/[0.05] px-4 py-3.5 text-left transition-colors hover:bg-pane/[0.08]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-line/10 bg-accent/15 text-accent">
            <Cable size={15} />
          </span>
          <span className="flex-1">
            <span className="block font-display text-sm text-ink">Tool access</span>
            <span className="block text-[11px] text-ink-dim">Wire stores into your installed tools</span>
          </span>
          <ChevronRight size={14} className="text-ink-dim/60 transition-transform group-hover:translate-x-0.5" />
        </button>
      </section>
    </div>
  )
}

const ScopeRow = ({ name, description, custom, onClick }: { name: string; description: string; custom?: boolean; onClick: () => void }) => (
  <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition-colors hover:border-line/10 hover:bg-pane/[0.06]">
    <div className="min-w-0 flex-1">
      <p className="flex items-center gap-2 text-sm text-ink">
        {name}
        {custom && <Chip>custom</Chip>}
      </p>
      <p className="truncate text-[11px] text-ink-dim">{description}</p>
    </div>
    <ChevronRight size={14} className="text-ink-dim/50 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-dim" />
  </button>
)

/* ===== Scope detail: hydration form + entries ===== */

const ScopeView = ({ scope, onDeleted }: { scope: string; onDeleted: () => void }) => {
  const builtin = getBuiltinMeta(scope)
  const schemas = useContextSchemas()
  const custom = schemas.data?.find((s) => s.key === scope)
  const records = useScopeRecords(scope)
  const createRecord = useCreateRecord(scope)
  const deleteRecord = useDeleteRecord(scope)
  const deleteSchema = useDeleteSchema()

  const fields = builtin?.fields ?? custom?.fields ?? []

  return (
    <div className="space-y-5">
      <section className="pane-edge rounded-2xl border border-line/10 bg-pane/[0.04] p-4">
        <p className="engraved mb-3">Add entry</p>
        {fields.length > 0 ? (
          <DynamicForm fields={fields} arrayFields={builtin?.arrayFields} jsonFields={builtin?.jsonFields} pending={createRecord.isPending} onSubmit={(data) => createRecord.mutateAsync(data)} />
        ) : (
          <p className="text-xs text-ink-dim">Loading schema…</p>
        )}
      </section>

      <section className="space-y-2">
        <p className="engraved px-1">Entries</p>
        {records.isLoading && (
          <div className="flex justify-center py-6 text-ink-dim">
            <Loader2 size={16} className="animate-spin" />
          </div>
        )}
        {records.isError && <ErrorNote error={records.error} />}
        {records.data?.length === 0 && <p className="px-1 py-3 text-center text-xs italic text-ink-dim/70">Emptier than a Monday-morning promise. Add the first entry above.</p>}
        <AnimatePresence initial={false}>
          {(records.data ?? []).map((row) => (
            <RecordCard key={row.id} row={row} onDelete={() => deleteRecord.mutate(row.id)} />
          ))}
        </AnimatePresence>
      </section>

      {custom && (
        <GlassButton variant="danger" size="sm" className="w-full" disabled={deleteSchema.isPending} onClick={() => deleteSchema.mutateAsync(scope).then(onDeleted)}>
          <Trash2 size={13} /> Delete this store and its entries
        </GlassButton>
      )}
    </div>
  )
}

const HIDDEN_KEYS = new Set(['id', 'userId', 'createdAt', 'updatedAt', 'scopeKey'])

const RecordCard = ({ row, onDelete }: { row: AnyRecordRow; onDelete: () => void }) => {
  const payload = typeof row.data === 'object' && row.data !== null && !Array.isArray(row.data) ? (row.data as Record<string, unknown>) : row
  const entries = Object.entries(payload).filter(([k, v]) => !HIDDEN_KEYS.has(k) && v !== null && v !== '')

  return (
    <motion.div layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="group rounded-xl border border-line/[0.08] bg-pane/[0.04] px-3.5 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <dl className="min-w-0 flex-1 space-y-0.5">
          {entries.map(([k, v]) => (
            <div key={k} className="flex gap-2 text-xs">
              <dt className="shrink-0 font-medium text-ink-dim">{k}</dt>
              <dd className="truncate text-ink/90">{Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd>
            </div>
          ))}
        </dl>
        <button onClick={onDelete} aria-label="Delete entry" className="rounded-md p-1 text-ink-dim/50 opacity-0 transition-all hover:bg-clay/15 hover:text-clay-soft group-hover:opacity-100">
          <Trash2 size={13} />
        </button>
      </div>
      {typeof row.createdAt === 'string' && <p className="mt-1.5 text-[10px] text-ink-dim/60">{new Date(row.createdAt).toLocaleString()}</p>}
    </motion.div>
  )
}

const ErrorNote = ({ error }: { error: unknown }) => {
  const e = asApiError(error)
  return (
    <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">
      {e.message} <span className="opacity-70">({e.code})</span>
    </p>
  )
}
