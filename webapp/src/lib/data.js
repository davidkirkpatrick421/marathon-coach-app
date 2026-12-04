// Monday anchor — week 1 = Mon 4 May 2026 (matches mcp-server PLAN_START)
export const PLAN_START = new Date('2026-05-04')
export const RACE_DATE = new Date('2027-05-02')
export const RACE_WEEK = 52
export const TOTAL_WEEKS = 52

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

export function weekOfDate(date) {
  return Math.floor((new Date(date) - PLAN_START) / WEEK_MS) + 1
}

export function getCurrentWeek() {
  return Math.min(Math.max(weekOfDate(new Date()), 1), TOTAL_WEEKS)
}

export function daysToRace() {
  return Math.max(0, Math.ceil((RACE_DATE - new Date()) / (24 * 60 * 60 * 1000)))
}

export function getWeekDates(weekNum) {
  const start = new Date(PLAN_START)
  start.setDate(start.getDate() + (weekNum - 1) * 7)
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  const fmt = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return `${fmt(start)} – ${fmt(end)}`
}

export const goals = [
  { label: 'North Star', time: 'Sub 3:00', pace: '4:15/km', emoji: '⭐', color: '#f59e0b', note: 'Everything clicks, mileage exceeds expectations' },
  { label: 'A Goal', time: '3:15–3:30', pace: '4:37–4:58/km', emoji: '🎯', color: '#f97316', note: 'Solid year, consistent training, no major injury' },
  { label: 'B Goal', time: '3:45–4:00', pace: '5:19–5:41/km', emoji: '✅', color: '#22c55e', note: 'Realistic given 3 days/week — still a massive PB' },
]

export const baseline = [
  { label: 'Previous Marathon', value: '5:09', sub: 'Belfast — injury hampered' },
  { label: 'Garmin 5K Prediction', value: '26:56', sub: '5:23/km' },
  { label: 'Garmin Marathon Prediction', value: '4:53:20', sub: 'Baseline — May 2026' },
  { label: 'Current Easy Pace', value: '~7:29/km', sub: 'Zone 2 effort' },
  { label: 'Weekly Run Days', value: '3 days', sub: '+ gym 1–2x + cycling' },
  { label: 'Race Target', value: 'May 2027', sub: 'Belfast Marathon' },
]

// Static fallback — the live source is the plan_phases table (see usePlanPhases)
export const phases = [
  { id: 1, number: 1, name: 'Foundation',          startWeek: 1,  endWeek: 16, weeks: '1–16',  dates: 'May–Aug 2026',     goal: 'Build structural readiness. All running easy. Tendons, glutes, aerobic engine.' },
  { id: 2, number: 2, name: 'Break',               startWeek: 17, endWeek: 30, weeks: '17–30', dates: 'Aug–Nov 2026',     goal: 'Unplanned break — Mournes event, ankle roll, life. No structured training.' },
  { id: 3, number: 3, name: 'Aerobic Development', startWeek: 31, endWeek: 38, weeks: '31–38', dates: 'Dec 2026–Jan 2027', goal: 'Rebuild from ~12km/week. All easy, strides from week 35, 5km benchmark in week 38.' },
  { id: 4, number: 4, name: 'Marathon Build',      startWeek: 39, endWeek: 49, weeks: '39–49', dates: 'Jan–Apr 2027',     goal: 'One quality session per week, MP segments in long runs, half marathon tune-up, long run peaks at 30km.' },
  { id: 5, number: 5, name: 'Taper',               startWeek: 50, endWeek: 52, weeks: '50–52', dates: 'Apr–May 2027',     goal: 'Cut volume, keep sharpness. Race Sunday 2 May 2027.' },
]

export const phaseExitTargets = {
  Foundation: [
    ['Long run',          '15–17km comfortably'],
    ['Weekly mileage',    '25–30km'],
    ['Easy pace',         'Drifting to 6:00–6:30/km naturally'],
    ['Cycling',           '50km+ rides with solid fuelling'],
    ['Body feel',         'Robust, not managed'],
    ['Garmin prediction', 'Should show clear improvement'],
  ],
  'Aerobic Development': [
    ['Long run',       '11km easy, no tibialis flare-up'],
    ['Weekly mileage', '20–23km, 3 runs every week'],
    ['Easy pace',      'Under 7:00/km at HR ≤120–125'],
    ['Cadence',        '160+ spm on easy runs'],
    ['Benchmark',      'parkrun 5km time logged (week 38)'],
    ['Habits',         'Strength 1–2x/week, sleep back on track'],
  ],
  'Marathon Build': [
    ['Long run',       '30km completed with race fuelling'],
    ['Weekly mileage', 'Peak ~49km (3 runs) + cycling'],
    ['Half marathon',  'Sub-1:52 → on track for 3:45–4:00'],
    ['MP feel',        '10km @ 5:20–5:40/km feels controlled'],
    ['Threshold',      '25min continuous tempo'],
    ['Body feel',      'No niggles carried into taper'],
  ],
  Taper: [
    ['Volume',     'Down ~25% then ~45% from peak'],
    ['Sharpness',  'MP sessions feel easy'],
    ['Race plan',  'Pacing + fuelling plan written down'],
    ['Kit',        'Nothing new on race day'],
    ['Sleep',      '8h+ nights in race week'],
    ['Race day',   'Sun 2 May 2027 — Belfast'],
  ],
}

export const phase1Weeks = [
  { week: 1,  run1: '3km easy', run2: '4km easy', longRun: '5km easy',  total: '12km', gym: 'Strength A', cycling: '20–25km', deload: false },
  { week: 2,  run1: '3km easy', run2: '4km easy', longRun: '6km easy',  total: '13km', gym: 'Strength A', cycling: '20–25km', deload: false },
  { week: 3,  run1: '4km easy', run2: '5km easy', longRun: '7km easy',  total: '16km', gym: 'Strength A', cycling: '25–30km', deload: false },
  { week: 4,  run1: '3km easy', run2: '4km easy', longRun: '5km easy',  total: '12km', gym: 'Mobility',   cycling: '20km',    deload: true  },
  { week: 5,  run1: '4km easy', run2: '5km easy', longRun: '8km easy',  total: '17km', gym: 'Strength A', cycling: '30km',    deload: false },
  { week: 6,  run1: '4km easy', run2: '6km easy', longRun: '9km easy',  total: '19km', gym: 'Strength A', cycling: '30–35km', deload: false },
  { week: 7,  run1: '5km easy', run2: '6km easy', longRun: '10km easy', total: '21km', gym: 'Strength A', cycling: '35km',    deload: false },
  { week: 8,  run1: '4km easy', run2: '5km easy', longRun: '7km easy',  total: '16km', gym: 'Mobility',   cycling: '25km',    deload: true  },
  { week: 9,  run1: '5km easy', run2: '7km easy', longRun: '12km easy', total: '24km', gym: 'Strength B', cycling: '40km',    deload: false },
  { week: 10, run1: '5km easy', run2: '7km easy', longRun: '13km easy', total: '25km', gym: 'Strength B', cycling: '40km',    deload: false },
  { week: 11, run1: '6km easy', run2: '8km easy', longRun: '14km easy', total: '28km', gym: 'Strength B', cycling: '45km',    deload: false },
  { week: 12, run1: '5km easy', run2: '6km easy', longRun: '10km easy', total: '21km', gym: 'Mobility',   cycling: '30km',    deload: true  },
  { week: 13, run1: '6km easy', run2: '8km easy', longRun: '15km easy', total: '29km', gym: 'Strength B', cycling: '45–50km', deload: false },
  { week: 14, run1: '6km easy', run2: '8km easy', longRun: '16km easy', total: '30km', gym: 'Strength B', cycling: '50km',    deload: false },
  { week: 15, run1: '7km easy', run2: '9km easy', longRun: '17km easy', total: '33km', gym: 'Strength B', cycling: '50–55km', deload: false },
  { week: 16, run1: '6km easy', run2: '7km easy', longRun: '12km easy', total: '25km', gym: 'Mobility',   cycling: '35km',    deload: true  },
]

export const strengthA = [
  { exercise: 'Glute Bridges',              sets: '3×15',         note: 'Squeeze at top, hold 1 sec' },
  { exercise: 'Calf Raises — Eccentric',    sets: '3×15 each',    note: 'Slow 3-sec lower. Do single leg' },
  { exercise: 'Single-Leg Squat (to box)',  sets: '3×8 each',     note: 'Control the descent' },
  { exercise: 'Side-Lying Hip Abduction',   sets: '3×15',         note: 'Slow and controlled' },
  { exercise: 'Dead Bug',                   sets: '3×10',         note: 'Lower back pressed to floor throughout' },
  { exercise: 'Hip Flexor Stretch Hold',    sets: '2 min each',   note: 'Kneeling lunge position' },
]

export const strengthB = [
  { exercise: 'Bulgarian Split Squat',              sets: '3×10 each',          note: 'Dumbbells, rear foot elevated' },
  { exercise: 'Romanian Deadlift',                  sets: '3×10',               note: 'Hinge at hips, soft knee' },
  { exercise: 'Single-Leg Calf Raise (weighted)',   sets: '3×12',               note: 'Hold dumbbell, full range' },
  { exercise: 'Lateral Band Walks',                 sets: '3×15 each direction', note: 'Resistance band above knees' },
  { exercise: 'Copenhagen Plank',                   sets: '3×20 sec each',      note: 'Side plank, top foot on bench' },
  { exercise: 'Dead Bug',                           sets: '3×10',               note: 'Maintain lower back contact' },
]

export const nutritionPrinciples = [
  { title: 'Small deficit now',        body: '200–300 cal/day deficit in Phase 1 only. Not aggressive — one less snack or smaller portion. Drop the deficit entirely once Phase 3 starts.' },
  { title: 'Protein is the lever',     body: '1.4–1.8g per kg of bodyweight daily. Keeps you full, supports recovery, preserves muscle. Eat protein throughout the day, not just at dinner.' },
  { title: 'Post-run protein window',  body: 'Within 30 minutes of finishing any run or gym session. Greek yoghurt, eggs, protein shake — whatever works. Non-negotiable habit to build now.' },
  { title: 'Carbs around training',    body: 'More carbs on run days and gym days, less on rest days. Don\'t slash carbs entirely — you need them. Just earn them on training days.' },
  { title: 'Healthy fats — don\'t skip', body: 'Olive oil, eggs, avocado, oily fish (salmon, mackerel). Fat intake stays relatively constant throughout the training year.' },
  { title: 'Chef life — pre-shift meal', body: 'Eat a proper meal before shifts. Late-night post-shift eating is where most belly fat accumulates. Front-load fuel, don\'t back-load it.' },
]

export const keyPrinciples = [
  { icon: '🟢', title: '80% Easy',               body: 'Most runs should be genuinely conversational. If you\'re breathing hard, slow down. Easy now = fast later.' },
  { icon: '🚴', title: 'Cycling = Training',      body: 'Not a compromise. Non-impact aerobic work is a gift for someone with a knee history. A 2hr ride contributes meaningfully to your engine.' },
  { icon: '🏋️', title: 'Never Skip Strength',    body: 'Most runners drop it when mileage climbs. That\'s exactly when you need it most. It\'s your injury insurance.' },
  { icon: '📅', title: 'Deload Weeks Are Sacred', body: 'Every 4th week is lighter. This is when adaptation happens. Don\'t skip them because you feel good.' },
  { icon: '📋', title: 'Stick to the Plan',       body: 'Don\'t add distance or effort mid-session. The plan is cumulative. Individual heroics wreck the pattern.' },
  { icon: '🩺', title: 'Get a Physio',            body: 'Book now while volume is low. Fix the knee pattern before mileage climbs. Highest ROI thing you can do.' },
]
