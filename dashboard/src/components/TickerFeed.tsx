import type { AgentEvent } from '../lib/api'

/** Recent events for one room. Shows the latest 6. */
export default function TickerFeed({ events }: { events: AgentEvent[] }) {
  if (events.length === 0) {
    return <p className="mt-3 text-xs text-slate-600">No recent events.</p>
  }
  return (
    <ul className="mt-3 space-y-1 border-t border-slate-800 pt-3">
      {events.slice(0, 6).map((e) => (
        <li key={e.id} className="flex justify-between gap-2 text-xs">
          <span className="text-slate-400">
            <span className="text-slate-600">{e.type}</span> {e.message}
          </span>
          <time className="shrink-0 text-slate-600">
            {new Date(e.created_at).toLocaleTimeString()}
          </time>
        </li>
      ))}
    </ul>
  )
}
