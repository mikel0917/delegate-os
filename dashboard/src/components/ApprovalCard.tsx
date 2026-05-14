import { useState } from 'react'
import { approveItem, rejectItem, type Approval } from '../lib/api'

export default function ApprovalCard({
  approval,
  onDecided,
}: {
  approval: Approval
  onDecided: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const decide = async (action: 'approve' | 'reject') => {
    setBusy(true)
    setError(null)
    try {
      if (action === 'approve') {
        await approveItem(approval.id)
      } else {
        const reason = window.prompt('Reason for rejection?') ?? ''
        await rejectItem(approval.id, reason)
      }
      onDecided()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold capitalize">
          {approval.agent_id ?? 'unknown'} · {approval.asset_type ?? 'asset'}
        </h2>
        <span className="text-xs text-slate-600">#{approval.id}</span>
      </div>

      {approval.asset_url && (
        <a
          href={approval.asset_url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block truncate text-xs text-sky-400 hover:underline"
        >
          {approval.asset_url}
        </a>
      )}

      {approval.brief && (
        <p className="mt-2 text-sm text-slate-300">{approval.brief}</p>
      )}
      {approval.diff_summary && (
        <p className="mt-1 text-xs text-slate-500">
          Changed: {approval.diff_summary}
        </p>
      )}

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => decide('approve')}
          disabled={busy}
          className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium hover:bg-emerald-500 disabled:opacity-50"
        >
          Approve
        </button>
        <button
          onClick={() => decide('reject')}
          disabled={busy}
          className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium hover:bg-red-500 disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    </section>
  )
}
