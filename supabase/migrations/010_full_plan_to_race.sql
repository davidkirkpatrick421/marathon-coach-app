-- Full plan to race day: Belfast Marathon, Sunday 2 May 2027 (last day of week 52).
-- Week 1 = Mon 2026-05-04 (Monday anchor, matches PLAN_START in server + webapp).
-- Weeks 17–30 were an unplanned break (training stopped mid-July, Mournes event 19 Sep,
-- ankle roll). Restart in late Nov at ~12km/week. Plan targets the B goal (3:45–4:00).

-- 1. Session description columns (quality session text; `notes` stays for coaching notes)
ALTER TABLE plan_weeks
  ADD COLUMN IF NOT EXISTS run1_session     TEXT,
  ADD COLUMN IF NOT EXISTS run2_session     TEXT,
  ADD COLUMN IF NOT EXISTS long_run_session TEXT;

ALTER TABLE plan_weeks
  ADD CONSTRAINT plan_weeks_week_number_key UNIQUE (week_number);

ALTER TABLE plan_phases
  ADD CONSTRAINT plan_phases_phase_number_key UNIQUE (phase_number);

-- 2. Phases
UPDATE plan_phases
SET start_date = '2026-05-04', end_date = '2026-08-23', active = false
WHERE phase_number = 1;

INSERT INTO plan_phases (phase_number, name, start_date, end_date, goal, active) VALUES
  (2, 'Break',               '2026-08-24', '2026-11-29', 'Unplanned break — Mournes event, ankle roll, life. No structured training.', false),
  (3, 'Aerobic Development', '2026-11-30', '2027-01-24', 'Rebuild from ~12km/week. All easy, strides from week 35, 5km benchmark in week 38.', true),
  (4, 'Marathon Build',      '2027-01-25', '2027-04-11', 'One quality session per week, MP segments in long runs, half marathon tune-up, long run peaks at 30km.', false),
  (5, 'Taper',               '2027-04-12', '2027-05-02', 'Cut volume, keep sharpness. Race Sunday 2 May 2027.', false)
ON CONFLICT (phase_number) DO NOTHING;

-- 3. Break weeks 17–30 (no targets)
INSERT INTO plan_weeks (week_number, phase_id, is_deload, notes)
SELECT g.wk, p.id, false, 'Training break — no structured plan this week.'
FROM plan_phases p, generate_series(17, 30) AS g(wk)
WHERE p.phase_number = 2
ON CONFLICT (week_number) DO NOTHING;

-- 4. Weeks 31–52
INSERT INTO plan_weeks (
  week_number, phase_id, run1_target_km, run2_target_km, long_run_target_km, total_target_km,
  gym_session, cycling_target_km, is_deload, run1_session, run2_session, long_run_session, notes
)
SELECT w.wk, p.id, w.r1, w.r2, w.lr, w.r1 + w.r2 + w.lr, w.gym, w.cyc, w.deload, w.s1, w.s2, w.slr, w.notes
FROM plan_phases p
JOIN (VALUES
  -- Phase 3 — Aerobic Development
  (3, 31, 3::decimal, 4::decimal, 5::decimal,  'Strength A', 20::decimal, false, NULL, NULL, NULL,
      'Restart week. All easy — HR ≤120 where possible, walk breaks are fine. Tibialis check after every run.'),
  (3, 32, 4, 4, 6,   'Strength A', 25, false, NULL, NULL, NULL, NULL),
  (3, 33, 4, 5, 7,   'Strength A', 25, false, NULL, NULL, NULL, NULL),
  (3, 34, 3, 4, 6,   'Mobility',   20, true,  NULL, NULL, NULL, 'Christmas week — deload. Keep moving, don''t chase volume.'),
  (3, 35, 5, 5, 8,   'Strength A', 30, false, NULL, '5km easy + 4×20s strides', NULL, NULL),
  (3, 36, 5, 6, 10,  'Strength B', 30, false, NULL, '6km easy + 6×20s strides', NULL, NULL),
  (3, 37, 6, 6, 11,  'Strength B', 35, false, NULL, '6km easy + 6×20s strides', NULL, NULL),
  (3, 38, 5, 5, 8,   'Mobility',   25, true,  'parkrun 5km benchmark (hard effort)', NULL, NULL,
      'Deload + benchmark. 5km time feeds race-time prediction and sets threshold pace for the build.'),
  -- Phase 4 — Marathon Build
  (4, 39, 7, 6, 13,  'Strength B', 35, false, 'Tempo: 3×8min @ threshold, 2min jog', NULL, NULL,
      'First quality session. Skip it if the tibialis is sore — run easy instead.'),
  (4, 40, 7, 7, 15,  'Strength B', 35, false, 'Tempo: 3×10min @ threshold, 2min jog', NULL, NULL, NULL),
  (4, 41, 8, 7, 16,  'Strength B', 40, false, 'Intervals: 6×800m @ 10K pace, 90s jog', NULL, NULL, NULL),
  (4, 42, 6, 6, 12,  'Mobility',   30, true,  NULL, NULL, NULL, NULL),
  (4, 43, 8, 8, 18,  'Strength B', 40, false, 'Tempo: 2×15min @ threshold, 3min jog', NULL, NULL, NULL),
  (4, 44, 9, 8, 20,  'Strength B', 40, false, NULL, NULL, '20km — last 5km @ marathon pace', NULL),
  (4, 45, 9, 8, 22,  'Strength B', 45, false, 'Intervals: 5×1km @ threshold, 2min jog', NULL, NULL, NULL),
  (4, 46, 5, 5, 21.1,'Mobility',   30, true,  NULL, NULL, 'Half marathon race / time trial',
      'Benchmark half. Taper the 2 days before; easy for 3–4 days after.'),
  (4, 47, 10, 8, 26, 'Strength B', 45, false, 'Tempo: 25min continuous @ threshold', NULL, NULL, NULL),
  (4, 48, 10, 9, 29, 'Strength B', 45, false, NULL, NULL, '29km incl. 10km @ marathon pace', 'Practise race-day fuelling.'),
  (4, 49, 10, 9, 30, 'Strength B (light)', 45, false, NULL, NULL, '30km easy — peak long run',
      'Peak week. Full race-day kit and fuelling rehearsal.'),
  -- Phase 5 — Taper
  (5, 50, 8, 8, 22,  'Strength B (light)', 35, false, NULL, NULL, '22km incl. 8km @ marathon pace', NULL),
  (5, 51, 7, 6, 14,  'Mobility',   25, false, 'Race pace: 3×2km @ MP, 2min jog', NULL, NULL, NULL),
  (5, 52, 5, 3, 42.2,'Mobility',   0,  false, '5km incl. 3×1km @ MP', '3km shakeout', 'RACE — Belfast Marathon',
      'Race week. Race Sunday 2 May 2027. Carb-load Fri/Sat, nothing new on race day.')
) AS w(phase_number, wk, r1, r2, lr, gym, cyc, deload, s1, s2, slr, notes)
  ON p.phase_number = w.phase_number
ON CONFLICT (week_number) DO NOTHING;

-- 5. Audit trail
INSERT INTO plan_adjustments (week_number, adjustment_type, original_plan, adjusted_plan, reason)
VALUES (
  31, 'phase_extension',
  'Plan seeded for Phase 1 only (weeks 1–16). Original 4-phase outline: Aerobic Dev 17–32, Build 33–48, Taper 49–51.',
  'Weeks 17–30 marked as Break. New phases: Aerobic Development 31–38, Marathon Build 39–49, Taper 50–52. Race Sun 2 May 2027. Peak 49km/week, long run 30km.',
  'Training stopped mid-July; restart late Nov at ~12km/week, easy pace ~7:40/km. Rebuilt plan targets B goal (3:45–4:00) with 3 runs/week + cycling, protecting left posterior tibialis.'
);
