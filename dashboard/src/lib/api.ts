import { useEffect, useRef, useState } from 'react'

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

// --- Types — mirror the Postgres schema (CLAUDE.md §5) ---------------------

export interface Agent {
  id: string
  name: string
  role: 'orchestrator' | 'researcher' | 'producer'
  vertical: string | null
  status: string
  current_task: string | null
  cadence_ms: number | null
  paused: boolean
  prompt_version_id: number | null
  created_at: string
  revenue_usd: number
}

export interface AgentEvent {
  id: number
  agent_id: string | null
  task_id: number | null
  type: string
  message: string | null
  delta_usd: number
  metadata: unknown
  created_at: string
}

export interface Approval {
  id: number
  agent_id: string | null
  task_id: number | null
  asset_url: string | null
  asset_type: string | null
  brief: string | null
  diff_summary: string | null
  status: string
  rejected_reason: string | null
  created_at: string
  decided_at: string | null
}

export interface PlaybookEntry {
  id: number
  vertical: string | null
  category: string | null
  finding: string
  evidence: unknown
  confidence: number
  active: boolean
  created_at: string
}

// --- Fetch wrappers --------------------------------------------------------

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`)
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`)
  return res.json() as Promise<T>
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`POST ${path} → ${res.status}`)
  return res.json() as Promise<T>
}

export const getAgents = () => get<Agent[]>('/agents')
export const getEvents = (limit = 50) => get<AgentEvent[]>(`/events?limit=${limit}`)
export const getApprovals = () => get<Approval[]>('/approvals?status=pending')
export const getPlaybook = () => get<PlaybookEntry[]>('/playbook')
export const approveItem = (id: number) => post<Approval>(`/approvals/${id}/approve`)
export const rejectItem = (id: number, reason: string) =>
  post<Approval>(`/approvals/${id}/reject`, { reason })

// --- Polling hook — the dashboard refreshes every 5s (CLAUDE.md §8) --------

/** Poll `fn` on an interval. Returns latest data, loading, error, and refetch. */
export function usePolling<T>(fn: () => Promise<T>, intervalMs = 5000) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn

  useEffect(() => {
    let active = true
    const tick = async () => {
      try {
        const result = await fnRef.current()
        if (active) {
          setData(result)
          setError(null)
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : String(e))
      } finally {
        if (active) setLoading(false)
      }
    }
    void tick()
    const handle = setInterval(tick, intervalMs)
    return () => {
      active = false
      clearInterval(handle)
    }
  }, [intervalMs])

  const refetch = () => {
    void fnRef.current().then(setData)
  }
  return { data, error, loading, refetch }
}
