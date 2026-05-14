import type { Agent, AgentEvent } from '../lib/api'
import TickerFeed from './TickerFeed'

const statusColor: Record<string, string> = {
  idle: 'bg-slate-600',
  working: 'bg-emerald-500',
  paused: 'bg-amber-500',
  error: 'bg-red-500',
}

export default function Room({
  agent,
  events,
}: {
  agent: Agent
  events: AgentEvent[]
}) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold">{agent.name}</h2>
          <p className="text-xs capitalize text-slate-500">
            {agent.role}
            {agent.vertical ? ` · ${agent.vertical}` : ''}
          </p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-slate-400">
          <span
            className={`h-2 w-2 rounded-full ${
              statusColor[agent.status] ?? 'bg-slate-600'
            }`}
          />
          {agent.status}
        </span>
      </div>

      <p className="mt-3 text-sm text-slate-300">
        {agent.current_task ?? (
          <span className="text-slate-600">idle — no current task</span>
        )}
      </p>

      {agent.role === 'producer' && (
        <p className="mt-2 text-sm text-emerald-400">
          Revenue: ${agent.revenue_usd.toFixed(2)}
        </p>
      )}

      <TickerFeed events={events} />
    </section>
  )
}
