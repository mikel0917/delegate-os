# Delegate.OS — v1 Build Brief

**Owner:** Mikel
**Status:** Pre-revenue. Greenfield repo. 14-day target window before May 31, 2026 (CS internship start).
**Hand-off target:** Claude Code in terminal, building locally on Mikel's machine, deploying to existing Vultr VPS.

---

## 1. What this is

A 5-room orchestrated agent system that runs three online businesses (Fiverr, Etsy, faceless YouTube) under human approval, plus a research agent that continuously feeds them market intelligence, plus an orchestrator that plans, verifies, and self-improves.

**The architecture is event-driven, not always-computing.** Agents are 24/7 *available* — they sleep until triggered (cron, webhook, IMAP, manual). They are not running constant token-burning loops. This keeps the whole system within a Claude Max subscription + a $10 OpenRouter deposit + small Anthropic API overflow capped at $20/month.

**This is NOT:**
- Fully autonomous (every outbound action — Fiverr message, Etsy publish, YouTube upload — passes a human approval queue first)
- A browser-automation play (Fiverr/Etsy don't allow it; we use APIs where they exist and human paste-and-send where they don't)
- A LangGraph/LangChain/Hermes-Agent framework project (n8n is the orchestrator; we don't need another)
- A get-rich-quick build (90-day realistic revenue: $50–$1,500 total across all three rooms with no prior operator experience)

---

## 2. Constraints (HARD)

These are non-negotiable. Every architectural decision flows from them.

| Constraint | Implication |
|---|---|
| Claude Max subscription is the orchestrator engine | Use Claude Code Routines for scheduled orchestrator work. Do NOT pipe Max through OpenClaw, Hermes Agent, or any third-party harness — Anthropic banned this on April 4, 2026 |
| Anthropic API key with **$20/month hard cap** set in the Console | Used only when n8n needs Claude programmatically outside a Routine. Cap blocks all requests above $20 |
| OpenRouter free tier ($10 one-time deposit, ~1,000 req/day per free model ID) | All executor work (script writing, prompt expansion, classification) runs on DeepSeek V3, Qwen3-Coder, Llama 4 Maverick. ~4,000 free executor req/day total |
| Existing Vultr VPS (Ubuntu, Docker Compose V2, n8n, Crawl4AI) | Reuse. No new infrastructure spend. Provision Postgres in a new container on the same VPS |
| Free image gen only | Pollinations.ai Flux endpoint (no key, `?nologo=true` for clean output). No Midjourney, no paid Ideogram |
| Free TTS only | Kokoro-82M (CPU-friendly, Apache 2.0). F5-TTS for voice cloning (CC-BY-NC, personal projects only) |
| No paid scraping APIs | Crawl4AI (existing container) + yt-dlp + YouTube Data API v3 free tier |
| Approval gate on EVERY outbound action | No fully unattended Fiverr message, Etsy publish, or YouTube upload. Every delivery passes through the approval queue |
| ~1-2 hours/day of Mikel's time post-May 31 | The stack must self-run with only approval clicks once internship starts |

---

## 3. The five rooms

### 3.1 Orchestrator — "The Cartographer" (role: orchestrator)
- **Engine:** Claude Sonnet 4.6 or Opus 4.6 (whichever the user prefers; Sonnet is the default — sufficient for planning, half the cost)
- **Fires when:** any producer or researcher pushes to the `tasks` table with `status='needs_plan'`; on Sunday-night meta-loop cron
- **Does:**
  1. Reads the incoming trigger payload + relevant playbook entries + agent's recent outcome history
  2. Writes a typed JSON plan (see §6) into the `tasks` table
  3. Verifies executor outputs against per-step success criteria; retries or escalates
  4. Runs the weekly self-improvement loop: reads each agent's outcomes, proposes prompt deltas, queues them for human approval

### 3.2 Recon — "The Archivist" (role: researcher)
- **Engine:** Crawl4AI (already running on Vultr) + Claude orchestrator for synthesis + DeepSeek for bulk summarization
- **Fires when:** cron, every 4 hours
- **Does:**
  1. Scrapes top YouTube outliers in target niche (YouTube Data API + yt-dlp for transcripts)
  2. Scrapes Etsy top sellers in target keyword cluster
  3. Scrapes Fiverr top-ranked gigs in target service category
  4. Extracts patterns (hooks, thumbnail formulas, listing keywords, price points, revision rates)
  5. Writes findings to the `playbook` table — every producer agent reads from this when generating

### 3.3 Fiverr Producer — "The Forgewright" (role: producer)
- **Service:** "I will design a high-CTR AI YouTube thumbnail, 24h delivery, unlimited revisions, $15"
- **Why this gig:** highest demand × lowest TOS-violation risk × fastest revenue feedback; sells to faceless YT creators (same audience our YouTube room competes with — useful market intel)
- **Fires when:** IMAP poll detects new order email from `noreply@fiverr.com`
- **Pipeline:** parse brief → Claude classifier → DeepSeek writes 3 prompt variants → Pollinations Flux renders 3 thumbnails → Claude vision QC (composition, text, emotion) → top pick goes to approval queue → Mikel approves → n8n drafts the Fiverr message in a copyable block → Mikel paste-and-sends in the Fiverr UI (Fiverr has no seller API)
- **Day-1 target:** 1 gig live, 5 portfolio pieces uploaded, one paid order in week 2

### 3.4 Etsy Producer — "The Cartwright" (role: producer)
- **Niche:** ADHD-friendly digital planners for university students (low competition, validated demand)
- **Fires when:** cron 2x/day to generate new draft listings; webhook on new orders
- **Pipeline:** keyword input → DeepSeek generates listing copy + tags → Pollinations Flux generates cover mockups → Canva editable template (Mikel has a base template) → Etsy Open API v3 `createDraftListing` (digital download, `type=download`) → approval queue → Mikel reviews and activates
- **Hard rate limit:** max 3 new listings/day (Etsy auto-flags content-farm patterns)
- **TOS:** select "Designed by a seller," include the standard AI-disclosure language in description, opt out of Offsite Ads immediately
- **Day-1 target:** account verified, 5 listings live by end of week 1

### 3.5 YouTube Producer — "The Lorekeeper" (role: producer)
- **Niche:** faceless long-form history (Cold War / Byzantine / pre-Columbian — proven by The Life Guide, evergreen, passes the inauthentic-content filter)
- **Fires when:** weekly cron on Sunday (one polished 15-min video per week, never daily)
- **Pipeline:** Recon picks topic from outlier scan → orchestrator writes 7-section outline → DeepSeek drafts each section → Claude rewrites the hook (this is the manual-curation layer that survives YouTube's policy review) → Kokoro TTS renders narration → Pollinations Flux + Wikimedia public-domain images for visuals → FFmpeg + MoviePy assembles → YouTube Data API uploads → "altered or synthetic content" toggle ON in Studio (manual or API)
- **First monetization target:** 90–180 days. Not a primary revenue driver in v1; build the muscle now

---

## 4. The stack (concrete)

```
┌─ Mikel's machine ─────────────────────────────────┐
│  Claude Code (terminal)  — orchestrator Routines  │
│  React/Vite dashboard    — local dev              │
└────────────────────────────────────────────────────┘
                       │
                       │ (deploys via git push, docker compose)
                       ▼
┌─ Vultr VPS (existing) ────────────────────────────┐
│  Docker Compose V2:                               │
│    postgres:16          (new — provision)         │
│    n8n:latest           (existing — keep)         │
│    crawl4ai:latest      (existing — keep)         │
│    kokoro-tts:custom    (new — Python + Kokoro)   │
│    api-gateway:flask    (new — exposes data)      │
│    dashboard:nginx      (new — serves React build)│
│  Nightly cron:                                    │
│    pg_dump → S3-style backup                      │
│    rotate logs                                    │
└────────────────────────────────────────────────────┘
                       │
                       │ HTTP calls
                       ▼
┌─ External services ───────────────────────────────┐
│  Anthropic API   ($20/mo hard cap)                │
│  OpenRouter       (free tier, $10 deposit)        │
│  Pollinations.ai  (free, no key)                  │
│  Etsy Open API v3 (OAuth)                         │
│  YouTube Data API (10K units/day free)            │
│  Fiverr IMAP      (Gmail/Proton inbox poll)       │
│  Telegram Bot     (approval-queue notifications)  │
└────────────────────────────────────────────────────┘
```

---

## 5. Postgres schema (v1)

```sql
-- 5 agents, one row each
CREATE TABLE agents (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  role         TEXT NOT NULL CHECK (role IN ('orchestrator','researcher','producer')),
  vertical     TEXT,                  -- 'fiverr','etsy','youtube',null for orch/recon
  status       TEXT DEFAULT 'idle',   -- idle, working, paused, error
  current_task TEXT,
  cadence_ms   INT,                   -- soft target between fires
  paused       BOOLEAN DEFAULT false,
  prompt_version_id INT,              -- FK → prompt_versions
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- planned + in-flight + completed work
CREATE TABLE tasks (
  id           SERIAL PRIMARY KEY,
  agent_id     TEXT REFERENCES agents(id),
  trigger      TEXT,                  -- 'cron','webhook','imap','manual','meta_loop'
  payload      JSONB,                 -- raw trigger data
  plan         JSONB,                 -- orchestrator's JSON plan (see §6)
  status       TEXT DEFAULT 'queued', -- queued, planning, executing, awaiting_approval, delivered, failed
  current_step INT DEFAULT 0,
  result       JSONB,
  cost_usd     NUMERIC(8,4) DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- everything that happens — feeds the dashboard ticker
CREATE TABLE events (
  id         SERIAL PRIMARY KEY,
  agent_id   TEXT REFERENCES agents(id),
  task_id    INT REFERENCES tasks(id),
  type       TEXT,        -- 'task_started','step_completed','revenue','error','approval_requested','approval_granted'
  message    TEXT,        -- human-readable, displayed in dashboard
  delta_usd  NUMERIC(8,2) DEFAULT 0,  -- for revenue events
  metadata   JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- recon writes here, producers read from here
CREATE TABLE playbook (
  id         SERIAL PRIMARY KEY,
  vertical   TEXT,        -- 'fiverr','etsy','youtube'
  category   TEXT,        -- 'hook_pattern','thumbnail_formula','listing_keyword','price_point'
  finding    TEXT NOT NULL,
  evidence   JSONB,       -- URLs, screenshots, view counts, etc.
  confidence NUMERIC(3,2) DEFAULT 0.5,
  active     BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- per-task outcome tracking — feeds the self-improvement loop
CREATE TABLE outcomes (
  id         SERIAL PRIMARY KEY,
  agent_id   TEXT REFERENCES agents(id),
  task_id    INT REFERENCES tasks(id),
  outcome    TEXT,        -- 'sold','approved','rejected','refunded','5_star','revision_requested','viral','dud'
  metric     TEXT,        -- 'rating','revenue','views','ctr','retention'
  value      NUMERIC,
  notes      TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- human-in-the-loop gate
CREATE TABLE approval_queue (
  id            SERIAL PRIMARY KEY,
  agent_id      TEXT REFERENCES agents(id),
  task_id       INT REFERENCES tasks(id),
  asset_url     TEXT,                  -- S3-style path to PNG / PDF / draft text
  asset_type    TEXT,                  -- 'thumbnail','listing','script','message_draft'
  brief         TEXT,
  diff_summary  TEXT,                  -- short human-readable "what changed since last approval"
  status        TEXT DEFAULT 'pending', -- pending, approved, rejected
  rejected_reason TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  decided_at    TIMESTAMPTZ
);

-- inbound orders (Fiverr via IMAP, Etsy via API)
CREATE TABLE orders (
  id            SERIAL PRIMARY KEY,
  platform      TEXT,                  -- 'fiverr','etsy'
  external_id   TEXT UNIQUE,           -- platform order id
  buyer_handle  TEXT,
  brief         TEXT,
  amount_usd    NUMERIC(8,2),
  status        TEXT DEFAULT 'new',    -- new, in_progress, delivered, refunded
  received_at   TIMESTAMPTZ DEFAULT NOW()
);

-- generated assets (provenance for QC + reuse)
CREATE TABLE artifacts (
  id         SERIAL PRIMARY KEY,
  agent_id   TEXT REFERENCES agents(id),
  task_id    INT REFERENCES tasks(id),
  type       TEXT,        -- 'image','pdf','docx','mp4','txt'
  url        TEXT,        -- S3-style path
  metadata   JSONB,       -- prompt used, model, seed, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- self-improvement loop: every prompt change versioned
CREATE TABLE prompt_versions (
  id          SERIAL PRIMARY KEY,
  agent_id    TEXT REFERENCES agents(id),
  prompt      TEXT NOT NULL,
  changelog   TEXT,        -- what changed and why
  deployed_at TIMESTAMPTZ,
  retired_at  TIMESTAMPTZ,
  score       NUMERIC,     -- post-hoc outcome score
  approved_by TEXT         -- 'mikel' once approved via dashboard
);
```

---

## 6. The orchestrator pattern

The orchestrator writes a typed JSON plan into `tasks.plan`. n8n executors read this plan, run each step, write results back. The orchestrator wakes again to verify and either complete or retry.

### Plan schema

```json
{
  "task_type": "fiverr_thumbnail_order",
  "input": { "order_id": "F-204", "brief": "Gaming channel, neon aesthetic, ..." },
  "steps": [
    {
      "id": 1,
      "type": "llm_call",
      "model": "deepseek/deepseek-chat-v3",
      "system": "You are a YouTube thumbnail prompt engineer...",
      "prompt": "Given this brief: {{input.brief}}, generate 3 diverse prompt variants...",
      "output_schema": { "prompts": ["string", "string", "string"] },
      "success_criteria": "exactly 3 prompts, each between 30 and 200 chars"
    },
    {
      "id": 2,
      "type": "image_gen",
      "provider": "pollinations",
      "model": "flux",
      "prompts": "{{step_1.output.prompts}}",
      "params": { "width": 1280, "height": 720, "nologo": true },
      "output_schema": { "image_urls": ["string", "string", "string"] }
    },
    {
      "id": 3,
      "type": "vision_qc",
      "model": "claude-sonnet-4-6",
      "images": "{{step_2.output.image_urls}}",
      "brief": "{{input.brief}}",
      "rubric": ["composition_3pt", "text_legibility", "face_emotion", "color_punch", "thumbnail_stoppage"],
      "output_schema": { "scores": [{"image": 0, "total": 0.0, "rationale": ""}] }
    },
    {
      "id": 4,
      "type": "db_write",
      "table": "approval_queue",
      "row": { "agent_id": "fiverr", "asset_url": "{{step_3.output.top_pick}}", "brief": "{{input.brief}}", "asset_type": "thumbnail" }
    },
    {
      "id": 5,
      "type": "notify",
      "channel": "telegram",
      "message": "Fiverr order F-204 ready for review"
    }
  ],
  "on_failure": "retry_then_escalate_to_orchestrator",
  "max_retries": 2
}
```

### Step types (v1)

| Type | What it does | Implementation |
|---|---|---|
| `llm_call` | Call an LLM (OpenRouter or Anthropic) | n8n HTTP node |
| `image_gen` | Hit Pollinations | n8n HTTP node |
| `tts` | Render Kokoro TTS | Python script via n8n Execute Command |
| `vision_qc` | Claude vision call to score output | n8n HTTP node to Anthropic API |
| `scrape` | Crawl4AI fetch | n8n HTTP node to Crawl4AI container |
| `db_write` | INSERT/UPDATE Postgres | n8n Postgres node |
| `http_post` | Generic external API call | n8n HTTP node |
| `notify` | Telegram / email | n8n nodes |
| `wait_for_approval` | Block until approval_queue row decided | n8n loop polling Postgres |

---

## 7. n8n workflows to build (v1)

1. **`recon_scheduled`** — cron every 4h → scrape YouTube/Etsy/Fiverr top performers in target niches → INSERT `tasks(agent_id=recon, trigger=cron)` → orchestrator wakes → plan → execute → write to `playbook`
2. **`fiverr_intake`** — IMAP poll every 60s on Fiverr-notification inbox → regex extract `order_id` and brief → INSERT `orders` + `tasks(agent_id=fiverr)` → orchestrator wakes
3. **`etsy_listing_cron`** — cron 2x/day → pull keyword from playbook → INSERT `tasks(agent_id=etsy)`
4. **`etsy_order_webhook`** — Etsy fires webhook on order → INSERT `orders` → auto-deliver digital file via Etsy API → log to `events`
5. **`youtube_weekly`** — cron Sunday 6pm → pull topic from playbook → INSERT `tasks(agent_id=youtube)`
6. **`orchestrator_dispatch`** — Postgres LISTEN on a NOTIFY channel; when `tasks.status='needs_plan'`, call Claude API → write plan to `tasks.plan`
7. **`executor_runner`** — polls `tasks WHERE status='executing'`; runs `tasks.plan.steps[current_step]`; writes step result; advances `current_step`; on completion sets `status='awaiting_approval'` or `delivered`
8. **`approval_notifier`** — polls `approval_queue WHERE status='pending'`; sends Telegram message with image + brief + approve/reject buttons
9. **`approval_handler`** — webhook from Telegram button → UPDATE `approval_queue.status` → wakes `executor_runner` to continue or abort
10. **`meta_loop`** — cron Sunday 11pm → orchestrator reads each agent's last 7 days of outcomes → generates prompt diff → INSERT `prompt_versions(approved_by=null)` for Mikel to review in dashboard

---

## 8. Dashboard (v1: simple; v2: pixel art)

### v1 frontend (build first — this weekend)
- Vite + React + Tailwind
- Reads from `/api/agents`, `/api/events`, `/api/approvals` (Flask API on Vultr)
- Polls every 5s (no WebSocket needed for v1)
- Each room shows: name, status, current task, recent events, revenue (if producer)
- Approval queue is a separate route: `/approvals` — shows pending items with approve/reject buttons (also reachable from Telegram)
- This is the *truthful* view. Idle rooms are idle. No fake activity.

### v2 frontend (Phase 5, post-internship)
- Phaser 3 + Tiled tilemap editor
- Free CC0 castle tilesets from itch.io
- Pixel-art NPC sprites with walk cycles
- NPCs walk between "task stations" within their room based on `agents.current_task`
- Particle bursts on revenue events
- Day/night cycle
- Sound effects (toggleable)
- **Do not build this in v1.** Pretty UI before pretty data is the Clause/Lumina trap.

---

## 9. Repository structure

```
delegate-os/
├── CLAUDE.md                      # this file, lives at repo root for Claude Code context
├── README.md
├── .env.example
├── docker-compose.yml             # postgres, kokoro-tts, api, dashboard, nginx
├── docker-compose.prod.yml        # overrides for Vultr deployment
│
├── sql/
│   ├── 001_initial.sql            # schema from §5
│   ├── 002_seed_agents.sql        # the 5 agent rows
│   └── 003_seed_prompts.sql       # initial prompt_versions
│
├── api/                           # Flask API exposing data to the dashboard
│   ├── app.py
│   ├── routes/
│   │   ├── agents.py
│   │   ├── events.py
│   │   ├── approvals.py
│   │   ├── playbook.py
│   │   └── prompts.py
│   ├── db.py
│   └── requirements.txt
│
├── agents/                        # orchestrator + executor logic
│   ├── orchestrator/
│   │   ├── plan.py                # Claude API call → JSON plan
│   │   ├── verify.py              # vision QC + success-criteria checks
│   │   └── meta_loop.py           # weekly self-improvement
│   ├── executors/
│   │   ├── llm_call.py
│   │   ├── image_gen.py           # Pollinations wrapper
│   │   ├── tts.py                 # Kokoro wrapper
│   │   ├── scrape.py              # Crawl4AI wrapper
│   │   └── runner.py              # main step-executor loop
│   ├── tools/
│   │   ├── etsy_api.py            # OAuth + Open API v3 wrapper
│   │   ├── youtube_api.py
│   │   ├── fiverr_imap.py         # IMAP order intake
│   │   ├── telegram.py
│   │   └── storage.py             # S3-style object storage
│   └── prompts/                   # versioned prompts as .md files, loaded into prompt_versions
│       ├── orchestrator_v1.md
│       ├── recon_v1.md
│       ├── fiverr_producer_v1.md
│       ├── etsy_producer_v1.md
│       └── youtube_producer_v1.md
│
├── n8n/                           # exported workflow JSON (commit to git so workflows are reproducible)
│   ├── recon_scheduled.json
│   ├── fiverr_intake.json
│   ├── etsy_listing_cron.json
│   ├── etsy_order_webhook.json
│   ├── youtube_weekly.json
│   ├── orchestrator_dispatch.json
│   ├── executor_runner.json
│   ├── approval_notifier.json
│   ├── approval_handler.json
│   └── meta_loop.json
│
├── dashboard/                     # Vite + React frontend
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Castle.tsx         # the 5-room view
│   │   │   ├── Approvals.tsx
│   │   │   └── Playbook.tsx
│   │   ├── components/
│   │   │   ├── Room.tsx
│   │   │   ├── TickerFeed.tsx
│   │   │   └── ApprovalCard.tsx
│   │   └── lib/api.ts
│   └── package.json
│
├── scripts/                       # ops
│   ├── deploy.sh                  # git pull + docker compose up -d on Vultr
│   ├── backup_db.sh
│   ├── rotate_keys.sh
│   └── seed_playbook.py           # bootstrap recon playbook with manual entries
│
└── docs/
    ├── architecture.md
    ├── runbook.md                 # what to do when X breaks
    └── approval_workflow.md
```

---

## 10. What NOT to do (hard rules)

| Rule | Reason |
|---|---|
| Do not connect Max subscription to OpenClaw, Hermes Agent, or any third-party harness | Anthropic banned this April 4, 2026; account flagged |
| Do not run Playwright/Puppeteer against Fiverr or Etsy as the primary intake mechanism in v1 | Ban risk; IMAP + manual paste-and-send is the safe pattern |
| Do not auto-upload to YouTube without the "altered or synthetic content" toggle ON | YouTube's inauthentic-content policy demonetizes channel-wide |
| Do not upload more than 3 new Etsy listings per day | Etsy auto-flags content-farm patterns |
| Do not skip the AI-disclosure language in Etsy listing descriptions | Mandatory per June 2025 Creativity Standards |
| Do not buy verified Fiverr accounts | TOS violation; instant ban when caught |
| Do not commit `.env` to git | Mikel's Resend and Scrape.do keys were already exposed in prior screenshots — **rotate them before this project starts** |
| Do not run more than 1 YouTube video upload per week | Daily uploads = AI-slop flag |
| Do not generate Etsy listings that are visually near-duplicates | Same flag |
| Do not pay the Anthropic API without the $20/month console cap | Cost spike risk; the cap is the safety net |
| Do not build the Phaser pixel dashboard in v1 | Build the data flow first, the visualization later |
| Do not add a 4th or 5th vertical (Roblox, etc.) until one room is generating real revenue | Architecture exists to be extended; one vertical at a time is the discipline |

---

## 11. Build phases

### Phase 0 — Shared stack (weekend 1, May 17–18)
- [ ] Provision Postgres 16 container on Vultr, add to existing `docker-compose.yml`
- [ ] Run `sql/001_initial.sql` + `002_seed_agents.sql`
- [ ] Anthropic API key created, **$20/month hard cap set in Console** before any test call
- [ ] OpenRouter account created, $10 deposit, 4 free model IDs added to env
- [ ] Telegram bot created for approval notifications
- [ ] Flask API skeleton with `/agents`, `/events`, `/approvals` endpoints reading from Postgres
- [ ] Vite + React dashboard scaffold polling `/agents` every 5s, showing the 5 rooms in a simple grid
- [ ] First end-to-end test: a manual INSERT into `events` shows up in the dashboard within 5s
- [ ] Rotate Resend and Scrape.do API keys, store in new `.env` on Vultr (NEVER committed)

### Phase 1 — Recon (weekend 2, May 24–25)
- [ ] Crawl4AI workflow scraping top 50 YouTube videos in 1 niche (start: "Cold War history")
- [ ] `executor_runner` n8n workflow that picks up a recon task and runs the scrape step
- [ ] `orchestrator_dispatch` workflow calling Claude to synthesize findings into playbook entries
- [ ] First playbook entry written; visible in dashboard
- [ ] Recon scheduled cron firing every 4h
- [ ] At least 20 playbook entries in Postgres by end of weekend

### Phase 2 — Fiverr producer (pre-internship week, May 26–30, evenings)
- [ ] Fiverr account verified (do this manually, real ID, real photo)
- [ ] 5 portfolio thumbnails generated manually via Pollinations + Pillow text overlay, uploaded to Fiverr gig
- [ ] Gig title, description, tags, pricing locked in
- [ ] **One Fiverr gig live**
- [ ] IMAP-poll workflow detects test email from a personal address simulating an order
- [ ] Producer pipeline runs end-to-end on the simulated order, ends in approval queue
- [ ] Telegram notification fires with thumbnail attached
- [ ] Approve button works → draft message appears for paste-and-send

### Phase 3 — Etsy producer (June, evenings)
- [ ] Etsy seller account verified
- [ ] OAuth app registered; tokens stored in `.env`
- [ ] Canva base template for ADHD planner created (manual)
- [ ] Listing-generator pipeline: keyword → copy + cover → `createDraftListing` → approval queue
- [ ] First 5 listings live by end of June

### Phase 4 — YouTube producer (July+)
- [ ] Channel created, About section + branding
- [ ] Weekly pipeline: research → outline → script → Kokoro TTS → Pollinations visuals → FFmpeg assemble → upload
- [ ] AI-disclosure toggle automated via YouTube Data API
- [ ] First video published

### Phase 5 — Pixel dashboard (September+)
- [ ] Phaser 3 + Tiled
- [ ] Itch.io CC0 castle tileset selected
- [ ] One room rendering with a walking NPC sprite
- [ ] NPC walk path bound to `agents.current_task`
- [ ] Cut over from v1 React grid to Phaser canvas (keep v1 as fallback)

### Phase 6 — Meta-loop (Phase 5 parallel)
- [ ] Sunday-night Claude Code Routine reading outcomes
- [ ] Prompt diff generator
- [ ] Dashboard view at `/prompts` showing pending diffs with approve/retire buttons
- [ ] First approved diff deployed; old version retired

---

## 12. Success criteria for v1

- [ ] **One paying Fiverr order received and delivered through the pipeline before May 31** — this is the only metric that matters
- [ ] 20+ playbook entries automatically generated by Recon
- [ ] Dashboard shows real (not simulated) agent activity from Postgres
- [ ] All approval gates respected (no automated outbound message has bypassed Mikel)
- [ ] Total external monthly cost < $30 (Max subscription + ~$10 one-time OR deposit amortized + API overflow ≤ $20)
- [ ] Zero platform TOS violations

---

## 13. Future verticals (do not build in v1)

These are tracked here so they have a home, but the discipline is **one vertical at a time**.

- **Roblox / UGC**: Phaser dashboard already proves the pattern; add a "Game Studio" room that uses Meshy AI (free credits) for assets and Claude for Lua scripts. Reskin-and-publish loop on "Simulator"/"Obby" templates. Sept earliest.
- **Affiliate blogs**: bottom-of-funnel SEO with AI-drafted comparison posts. Lowest-effort room to add — same orchestrator, output is markdown to a static site. Late summer.
- **Newsletter**: free Beehiiv hosting, daily AI-curated finance/tech digest. Easy room but ad RPM is low until scale.
- **Pixel-art game studio**: full Phaser game shipped to itch.io for $5. Hobby-tier revenue but the Phaser stack is already in repo from Phase 5.

When adding a vertical: it gets one row in `agents`, one n8n workflow, one prompt file, and one room in the dashboard. The orchestrator, executor runner, approval queue, and playbook are reused unchanged. That's the whole point of the architecture.

---

## 14. First message to Claude Code (suggested)

```
I'm starting Delegate.OS — an agent orchestrator that runs Fiverr / Etsy / YouTube
businesses under human approval. The full brief is in CLAUDE.md at the repo root.

Goals for this session:
1. Bootstrap the repo structure per §9 of the brief
2. Write sql/001_initial.sql and 002_seed_agents.sql per §5
3. Write the docker-compose.yml adding Postgres 16 to my existing Vultr stack
   (existing services: n8n, crawl4ai — do not change them, just add postgres)
4. Scaffold the Flask API in /api with /agents, /events, /approvals endpoints
5. Scaffold the React dashboard in /dashboard reading those endpoints

Hard constraints — see §2 and §10 of the brief. Most important: do not use
LangChain, LangGraph, or any third-party agent framework. The orchestrator is
Claude Code Routines + n8n + Postgres. That's it.

Start with the repo bootstrap and schema. Show me the file tree when done and
wait for my approval before writing the Python or React code.
```

---

## 15. Open questions (resolve before Phase 0)

- [ ] **Where does Mikel run Claude Code from?** Local Mac/Windows machine, or directly SSH'd into Vultr? (Local is recommended — Vultr is for production deploy only)
- [ ] **Which Postgres password generator?** Pick one and use it for the new container
- [ ] **Object storage choice:** Vultr Object Storage (cheap, S3-compatible) vs. local volume + nginx-served static files (free). Recommend Vultr Object Storage for $5/mo if budget allows; local volume if not
- [ ] **Fiverr inbox:** new dedicated Gmail/Proton address for the bot to IMAP, or reuse existing? (Recommend new — keeps the IMAP poll from interfering with personal email)
- [ ] **Telegram bot:** new chat or new group? (Group is better — lets you forward approval requests to a future co-founder if needed)
- [ ] **Etsy niche commitment:** confirm "ADHD planners for university students" or pivot based on Recon's first scan?

---

*Brief version: 1.0 · May 14, 2026 · target ship date for v1: May 31, 2026*
