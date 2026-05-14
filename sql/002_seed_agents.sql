-- Delegate.OS — seed the 5 agent rows (brief §5 / §9)
-- One row per "room" in the dashboard. Re-runnable: ON CONFLICT DO NOTHING.
-- cadence_ms is a SOFT target derived from the §7 workflow schedules:
--   recon   = cron every 4h   -> 14_400_000 ms
--   etsy    = cron 2x/day     -> 43_200_000 ms
--   youtube = cron weekly     -> 604_800_000 ms
--   orchestrator / fiverr are event-driven (NOTIFY / IMAP) -> NULL

INSERT INTO agents (id, name, role, vertical, status, cadence_ms) VALUES
  ('orchestrator', 'Orchestrator',     'orchestrator', NULL,      'idle', NULL),
  ('recon',        'Recon',            'researcher',   NULL,      'idle', 14400000),
  ('fiverr',       'Fiverr Producer',  'producer',     'fiverr',  'idle', NULL),
  ('etsy',         'Etsy Producer',    'producer',     'etsy',    'idle', 43200000),
  ('youtube',      'YouTube Producer', 'producer',     'youtube', 'idle', 604800000)
ON CONFLICT (id) DO NOTHING;
