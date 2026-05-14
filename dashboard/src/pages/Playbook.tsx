import { getPlaybook, usePolling } from '../lib/api'

/** Recon's findings. Producers read this when generating (CLAUDE.md §5). */
export default function Playbook() {
  const { data: entries, error, loading } = usePolling(getPlaybook, 10000)

  if (loading) return <p className="text-slate-400">Loading playbook…</p>
  if (error) return <p className="text-red-400">API error: {error}</p>
  if (!entries || entries.length === 0) {
    return (
      <p className="text-slate-500">
        Playbook is empty — Recon hasn&apos;t run yet.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {entries.map((e) => (
        <div
          key={e.id}
          className="rounded border border-slate-800 bg-slate-900 p-3"
        >
          <div className="flex justify-between text-xs text-slate-500">
            <span>
              {e.vertical} · {e.category}
            </span>
            <span>confidence {e.confidence}</span>
          </div>
          <p className="mt-1 text-sm text-slate-200">{e.finding}</p>
        </div>
      ))}
    </div>
  )
}
