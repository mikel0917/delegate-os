-- Delegate.OS — initial schema (brief §5, v1)
-- Apply to a fresh Postgres 16 database. Idempotent-ish: safe on first init.
-- Tables are ordered by FK dependency. The agents <-> prompt_versions cycle
-- is resolved by adding agents.prompt_version_id's FK at the end (see bottom).

BEGIN;

-- 5 agents, one row each (orchestrator, recon, fiverr, etsy, youtube)
CREATE TABLE agents (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  role              TEXT NOT NULL CHECK (role IN ('orchestrator','researcher','producer')),
  vertical          TEXT,                  -- 'fiverr','etsy','youtube', null for orch/recon
  status            TEXT DEFAULT 'idle',   -- idle, working, paused, error
  current_task      TEXT,
  cadence_ms        INT,                   -- soft target between fires
  paused            BOOLEAN DEFAULT false,
  prompt_version_id INT,                   -- FK -> prompt_versions (added at bottom)
  created_at        TIMESTAMPTZ DEFAULT NOW()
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

-- everything that happens -- feeds the dashboard ticker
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

-- per-task outcome tracking -- feeds the self-improvement loop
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
  id              SERIAL PRIMARY KEY,
  agent_id        TEXT REFERENCES agents(id),
  task_id         INT REFERENCES tasks(id),
  asset_url       TEXT,                   -- S3-style path to PNG / PDF / draft text
  asset_type      TEXT,                   -- 'thumbnail','listing','script','message_draft'
  brief           TEXT,
  diff_summary    TEXT,                   -- short human-readable "what changed since last approval"
  status          TEXT DEFAULT 'pending', -- pending, approved, rejected
  rejected_reason TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  decided_at      TIMESTAMPTZ
);

-- inbound orders (Fiverr via IMAP, Etsy via API)
CREATE TABLE orders (
  id           SERIAL PRIMARY KEY,
  platform     TEXT,                  -- 'fiverr','etsy'
  external_id  TEXT UNIQUE,           -- platform order id
  buyer_handle TEXT,
  brief        TEXT,
  amount_usd   NUMERIC(8,2),
  status       TEXT DEFAULT 'new',    -- new, in_progress, delivered, refunded
  received_at  TIMESTAMPTZ DEFAULT NOW()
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

-- Resolve the agents <-> prompt_versions FK cycle now that both exist.
ALTER TABLE agents
  ADD CONSTRAINT agents_prompt_version_id_fkey
  FOREIGN KEY (prompt_version_id) REFERENCES prompt_versions(id);

-- Indexes for the hot read paths described in brief §7.
CREATE INDEX idx_tasks_status          ON tasks (status);              -- executor_runner / orchestrator_dispatch polls
CREATE INDEX idx_events_created_at     ON events (created_at DESC);    -- dashboard ticker feed
CREATE INDEX idx_approval_queue_status ON approval_queue (status);     -- approval_notifier polls pending
CREATE INDEX idx_playbook_lookup       ON playbook (vertical, active); -- producers read active findings by vertical
CREATE INDEX idx_orders_status         ON orders (status);

COMMIT;
