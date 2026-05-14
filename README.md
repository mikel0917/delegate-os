# Delegate.OS

An agent orchestrator that runs Fiverr / Etsy / YouTube micro-businesses under
human approval. The orchestrator is **Claude Code Routines + n8n + Postgres** —
no LangChain, no LangGraph, no third-party agent framework.

The full brief and architecture live in **[CLAUDE.md](./CLAUDE.md)**.

## Quickstart (Phase 0)

```bash
cp .env.example .env          # then fill in POSTGRES_PASSWORD and keys
docker compose up -d postgres # schema in sql/ auto-applies on first init
docker compose exec postgres psql -U delegate -d delegate_os -c '\dt'
```

## Repo layout

See CLAUDE.md §"Repository structure". Top level: `sql/` schema, `api/` Flask
data API, `agents/` orchestrator + executors, `n8n/` exported workflows,
`dashboard/` Vite+React frontend, `scripts/` ops, `docs/`.

## Status

v1 in progress. Target ship date: **May 31, 2026** — one paying Fiverr order
delivered end-to-end through the pipeline.
