# Delegate.OS — Build Plan (whole scope)

Concrete, segmented execution plan for the full v1 project. Derived from
`CLAUDE.md` §11 (build phases), expanded into file-level work with exit
criteria. **v1 = Phases 0–4 + 6. Phase 5 (Phaser dashboard) is explicitly
deferred** (CLAUDE.md §8, §10).

Status legend: ✅ done · 🔲 todo · ⏸ deferred

---

## Pre-flight — resolve before Phase 0 (CLAUDE.md §15)

These are decisions, not code. They block parts of Phase 0+.

- 🔲 Where Claude Code runs (recommend: local machine; Vultr = deploy target only)
- 🔲 Postgres password generator chosen; password placed in `.env` on Vultr
- 🔲 Object storage: Vultr Object Storage (S3-compatible, ~$5/mo) vs local volume + nginx
- 🔲 Fiverr intake inbox: dedicated new Gmail/Proton address (recommended)
- 🔲 Telegram: new **group** (lets approval requests be forwarded later)
- 🔲 Etsy niche: confirm "ADHD planners for university students" or pivot post-Recon

---

## Cross-cutting foundations (touched in every phase)

- **`sql/`** — 001 ✅, 002 ✅, `003_seed_prompts.sql` 🔲 (initial `prompt_versions` rows)
- **`docker-compose.yml`** — `postgres` ✅; add `api`, `kokoro-tts`, `dashboard` (nginx), and `docker-compose.prod.yml` overrides 🔲
- **`.env`** — never committed; rotate Resend + Scrape.do keys (§10) 🔲
- **`scripts/`** — `deploy.sh`, `backup_db.sh`, `rotate_keys.sh`, `seed_playbook.py` 🔲
- **`docs/`** — `architecture.md`, `runbook.md`, `approval_workflow.md` 🔲

---

## Phase 0 — Shared stack  *(weekend 1, May 17–18)*

**Goal:** data layer + truthful dashboard live; manual `events` INSERT visible in UI within 5s.

### Seg 0.1 — Database ✅ (mostly)
- ✅ `sql/001_initial.sql` (9 tables), `sql/002_seed_agents.sql` (5 agents)
- 🔲 Bring up `postgres` container, confirm schema + seed applied

### Seg 0.2 — Flask API (`/api`)
- `requirements.txt`, `db.py` (psycopg3 pool), `app.py` (factory + CORS + `/api/health`)
- `routes/`: `agents.py`, `events.py`, `approvals.py` (incl. `POST .../approve|reject`), `playbook.py`, `prompts.py`
- `api/Dockerfile` + `api` service in `docker-compose.yml`
- **Exit:** `curl /api/agents` returns 5 agents from Postgres

### Seg 0.3 — React dashboard (`/dashboard`)
- Vite + React + TS + Tailwind; config files + `npm install`
- `App.tsx` router; pages `Castle` / `Approvals` / `Playbook`; components `Room` / `TickerFeed` / `ApprovalCard`; `lib/api.ts` + 5s polling hook
- **Exit:** 5-room grid renders, polling `/api/agents` every 5s

### Seg 0.4 — External accounts (manual, not code)
- Anthropic API key + **$20/mo Console hard cap** before any call
- OpenRouter account, $10 deposit, free model IDs → `.env`
- Telegram bot created
- Rotate Resend + Scrape.do keys

### Seg 0.5 — End-to-end test
- Manual `INSERT` into `events` → appears in dashboard ticker within 5s
- **Phase exit:** ✅ all of the above

---

## Phase 1 — Recon agent  *(weekend 2, May 24–25)*

**Goal:** Recon autonomously fills `playbook` with ≥20 entries; visible in dashboard.

### Seg 1.1 — Executor core
- `agents/executors/runner.py` — step-executor loop (reads `tasks.plan`, runs step, advances `current_step`)
- `agents/executors/scrape.py` — Crawl4AI wrapper
- `agents/executors/llm_call.py` — OpenRouter/Anthropic call wrapper

### Seg 1.2 — Orchestrator core
- `agents/orchestrator/plan.py` — Claude API → typed JSON plan into `tasks.plan`
- `agents/orchestrator/verify.py` — success-criteria + output-schema checks
- `agents/prompts/orchestrator_v1.md`, `recon_v1.md`

### Seg 1.3 — n8n workflows
- `recon_scheduled.json` (cron 4h), `orchestrator_dispatch.json` (Postgres LISTEN/NOTIFY), `executor_runner.json`
- Export JSON into `n8n/`

### Seg 1.4 — Bootstrap + verify
- `scripts/seed_playbook.py` — manual starter entries
- **Phase exit:** Recon cron firing every 4h; ≥20 playbook entries; first entry visible in dashboard

---

## Phase 2 — Fiverr producer  *(May 26–30, evenings)*

**Goal:** one Fiverr gig live; producer pipeline runs end-to-end on a simulated order into the approval queue.

### Seg 2.1 — Tools
- `agents/tools/fiverr_imap.py` — IMAP order intake (regex `order_id` + brief)
- `agents/tools/telegram.py` — approval notifications
- `agents/tools/storage.py` — S3-style object storage
- `agents/executors/image_gen.py` — Pollinations Flux wrapper

### Seg 2.2 — Producer pipeline
- `agents/prompts/fiverr_producer_v1.md`
- Pipeline: parse brief → classifier → 3 prompt variants → 3 thumbnails → Claude vision QC → top pick → `approval_queue`
- `vision_qc` step support in `runner.py`

### Seg 2.3 — n8n workflows
- `fiverr_intake.json` (IMAP poll 60s), `approval_notifier.json`, `approval_handler.json` (Telegram webhook → `approval_queue` UPDATE)

### Seg 2.4 — Manual gig setup + verify
- Fiverr account verified (real ID); 5 portfolio thumbnails; gig live
- **Phase exit:** simulated order → pipeline → approval queue → Telegram fires → approve → draft message for paste-and-send
- **🎯 v1 success metric:** one *paying* Fiverr order delivered before May 31

---

## Phase 3 — Etsy producer  *(June, evenings)*

**Goal:** listing-generator pipeline live; first 5 listings published.

### Seg 3.1 — Tools
- `agents/tools/etsy_api.py` — OAuth + Open API v3 (`createDraftListing`, `type=download`)

### Seg 3.2 — Pipeline + workflows
- `agents/prompts/etsy_producer_v1.md`
- Pipeline: keyword → copy + tags → cover mockup → draft listing → `approval_queue`
- n8n: `etsy_listing_cron.json` (2x/day), `etsy_order_webhook.json`
- **Guardrails:** ≤3 listings/day; AI-disclosure language; opt out of Offsite Ads; no near-duplicates (§10)
- **Phase exit:** 5 listings live

---

## Phase 4 — YouTube producer  *(July+)*

**Goal:** weekly faceless-video pipeline; first video published with AI-disclosure toggle ON.

### Seg 4.1 — TTS + assembly
- `agents/executors/tts.py` — Kokoro wrapper; `kokoro-tts` service in `docker-compose.yml`
- FFmpeg + MoviePy assembly step in `runner.py`

### Seg 4.2 — Tools + pipeline
- `agents/tools/youtube_api.py` — Data API v3 (upload + "synthetic content" toggle)
- `agents/prompts/youtube_producer_v1.md`
- Pipeline: topic → 7-section outline → section drafts → Claude hook rewrite → TTS → visuals → assemble → upload
- n8n: `youtube_weekly.json` (Sunday cron)
- **Guardrails:** ≤1 upload/week; synthetic-content toggle ON (§10)
- **Phase exit:** first video published

---

## Phase 6 — Meta-loop  *(parallel with later phases)*

**Goal:** weekly self-improvement loop proposing prompt diffs for human approval.

- `agents/orchestrator/meta_loop.py` — reads each agent's last 7 days of `outcomes`, generates prompt diff
- n8n: `meta_loop.json` (Sunday 11pm cron) → `INSERT prompt_versions(approved_by=null)`
- Dashboard `/prompts` route — pending diffs with approve/retire buttons
- **Phase exit:** first approved diff deployed, old version retired

---

## Phase 5 — Pixel dashboard  ⏸ DEFERRED (post-internship, Sept+)

Phaser 3 + Tiled, CC0 castle tileset, NPC sprites bound to `agents.current_task`.
**Explicitly not built in v1** (§8, §10: "pretty UI before pretty data" trap).
Keep v1 React grid as fallback.

---

## v1 definition of done (CLAUDE.md §12)

- 🔲 One paying Fiverr order delivered through the pipeline before May 31 *(the metric that matters)*
- 🔲 20+ auto-generated playbook entries
- 🔲 Dashboard shows real (not simulated) activity
- 🔲 Every outbound action passed the approval gate
- 🔲 Total external monthly cost < $30
- 🔲 Zero platform TOS violations

---

## Suggested execution order

1. **Finish Phase 0** (Seg 0.2 → 0.3 → 0.5) — this is the existing detailed plan in `.claude/plans/dynamic-marinating-pond.md`
2. **Phase 1** — Recon proves the orchestrator/executor pattern end-to-end
3. **Phase 2** — Fiverr; stop and hit the paying-order metric before widening scope
4. **Phase 3 → 4** — one vertical at a time (§10: no parallel verticals until one earns)
5. **Phase 6** — meta-loop once there are real outcomes to learn from
6. **Phase 5** — deferred

Out of scope for v1: future verticals in §13 (Roblox, affiliate blogs, newsletter).
