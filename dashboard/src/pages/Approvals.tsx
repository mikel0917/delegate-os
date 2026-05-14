import { getApprovals, usePolling } from '../lib/api'
import ApprovalCard from '../components/ApprovalCard'

/** The human-in-the-loop gate. Also reachable via Telegram (CLAUDE.md §8). */
export default function Approvals() {
  const { data: approvals, error, loading, refetch } = usePolling(
    getApprovals,
    5000,
  )

  if (loading) return <p className="text-slate-400">Loading approvals…</p>
  if (error) return <p className="text-red-400">API error: {error}</p>
  if (!approvals) return null

  if (approvals.length === 0) {
    return (
      <p className="text-slate-500">
        No pending approvals. Every room is clear.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {approvals.map((a) => (
        <ApprovalCard key={a.id} approval={a} onDecided={refetch} />
      ))}
    </div>
  )
}
