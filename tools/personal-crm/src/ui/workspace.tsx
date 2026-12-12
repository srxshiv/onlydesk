'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Loader2, Mail } from 'lucide-react'
import { asApiError, Chip, GlassButton, useInvocation, useInvokeAction, useScopeRecords, useUpdateRecord, type ToolWorkspaceProps } from '@onlydesk/tool-ui-kit'
import type { RelationshipEntry } from '@onlydesk/shared-types'
import type { PingDraft } from '../handlers/crm'
import { ContactCard, daysSilent, isDecayed, Rolodex } from './rolodex'
import { InteractionBar } from './desk-icon'

/**
 * Personal CRM workspace — the Rolodex drum on the left, the pulled card on
 * the right. Decayed contacts can have re-connect pings drafted in one queue
 * run; drafts persist onto the cards.
 */
export const ToolWorkspace = (_props: ToolWorkspaceProps) => {
  const records = useScopeRecords('relationships')
  const update = useUpdateRecord('relationships')
  const invoke = useInvokeAction()
  const [selected, setSelected] = useState<RelationshipEntry | null>(null)
  const [invocationId, setInvocationId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const invocation = useInvocation(invocationId)

  const contacts = ((records.data ?? []) as unknown as RelationshipEntry[]).slice().sort((a, b) => daysSilent(b) - daysSilent(a))
  const decayedNoDraft = contacts.filter((c) => isDecayed(c) && !c.pingDraft)
  const running = invocation.data?.status === 'pending' || invocation.data?.status === 'running'

  // When the queued draft run lands, persist each draft onto its card.
  useEffect(() => {
    if (invocation.data?.status !== 'succeeded' || !invocationId) return
    const drafts = ((invocation.data.output as { drafts?: PingDraft[] } | null)?.drafts ?? [])
    for (const d of drafts) void update.mutateAsync({ id: d.id, patch: { pingDraft: d.draft } })
    setInvocationId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invocation.data?.status])

  const draftPings = async () => {
    setError(null)
    try {
      const inv = await invoke.mutateAsync({
        toolId: 'personal-crm',
        actionId: 'draft-pings',
        input: { contacts: decayedNoDraft.map((c) => ({ id: c.id, name: c.name, lastNote: c.interactions[c.interactions.length - 1]?.note ?? '', tags: c.tags, daysSilent: daysSilent(c) })) },
      })
      setInvocationId(inv.id)
    } catch (e) {
      setError(asApiError(e).message)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5 lg:flex-row lg:overflow-hidden">
      <div className="flex min-h-[400px] flex-1 flex-col rounded-2xl border border-line/10 bg-pane/[0.03]">
        {contacts.length === 0 && !records.isLoading ? (
          <p className="m-auto text-sm italic text-ink-dim/60">Zero connections. Time to go outside.</p>
        ) : (
          <Rolodex contacts={contacts} onSelect={setSelected} />
        )}
        <div className="border-t border-line/[0.08] p-3">
          <InteractionBar />
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-3 lg:w-[340px] lg:overflow-y-auto">
        {decayedNoDraft.length > 0 && (
          <GlassButton variant="accent" size="sm" onClick={draftPings} disabled={running || invoke.isPending}>
            {running ? <Loader2 size={13} className="animate-spin" /> : <Mail size={13} />}
            {running ? 'Drafting…' : `Draft pings for ${decayedNoDraft.length} gone-quiet contact${decayedNoDraft.length === 1 ? '' : 's'}`}
          </GlassButton>
        )}
        {(error || invocation.data?.status === 'failed') && <p className="rounded-lg border border-clay/25 bg-clay/10 px-3 py-2 text-xs text-clay-soft">{error ?? invocation.data?.error}</p>}

        {selected ? (
          <div className="space-y-3">
            <ContactCard contact={contacts.find((c) => c.id === selected.id) ?? selected} active />
            {(contacts.find((c) => c.id === selected.id) ?? selected).pingDraft && <PingNote draft={(contacts.find((c) => c.id === selected.id) ?? selected).pingDraft!} />}
            <div className="space-y-1.5">
              <p className="engraved">History</p>
              {[...(contacts.find((c) => c.id === selected.id) ?? selected).interactions].reverse().map((i, idx) => (
                <div key={idx} className="rounded-lg border border-line/[0.08] bg-pane/[0.04] px-3 py-2">
                  <p className="text-[11px] leading-relaxed text-ink/90">{i.note}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[10px] text-ink-dim/60">
                    {i.date}
                    {i.tags.map((t) => (
                      <Chip key={t}>{t}</Chip>
                    ))}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-line/15 px-4 py-6 text-center text-xs italic text-ink-dim/60">Spin the drum, click a card.</p>
        )}
      </div>
    </div>
  )
}

const PingNote = ({ draft }: { draft: string }) => {
  const [copied, setCopied] = useState(false)
  return (
    <div className="rounded-xl border border-accent/25 bg-accent/[0.07] px-3.5 py-3">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="engraved !text-[9px] flex items-center gap-1">
          <Mail size={10} className="text-accent" /> Suggested ping
        </p>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(draft)
            setCopied(true)
            setTimeout(() => setCopied(false), 1400)
          }}
          className="flex items-center gap-1 text-[10px] text-ink-dim transition-colors hover:text-ink"
        >
          {copied ? <Check size={10} className="text-moss-soft" /> : <Copy size={10} />} {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <p className="text-[11px] italic leading-relaxed text-ink/90">{draft}</p>
    </div>
  )
}
