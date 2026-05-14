import { getAgents, getEvents, usePolling } from '../lib/api'
import Room from '../components/Room'

/** The 5-room view. Truthful: idle rooms render idle (CLAUDE.md §8). */
export default function Castle() {
  const { data: agents, error, loading } = usePolling(getAgents, 5000)
  const { data: events } = usePolling(() => getEvents(100), 5000)

  if (loading) return <p className="text-slate-400">Loading rooms…</p>
  if (error) return <p className="text-red-400">API error: {error}</p>
  if (!agents) return null

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {agents.map((agent) => (
        <Room
          key={agent.id}
          agent={agent}
          events={(events ?? []).filter((e) => e.agent_id === agent.id)}
        />
      ))}
    </div>
  )
}
