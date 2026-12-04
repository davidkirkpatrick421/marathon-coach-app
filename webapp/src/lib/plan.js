// Shared plan helpers — phase styling + weekly mileage series for charts.
// Class strings are written out in full so Tailwind can see them at build time.

export const PHASE_META = {
  Foundation: {
    icon: 'terrain', colorHex: '#94A3B8',
    text: 'text-phase-foundation', bg: 'bg-phase-foundation', border: 'border-phase-foundation/30',
    glow: 'bg-phase-foundation/10',
  },
  Break: {
    icon: 'pause_circle', colorHex: '#64748B',
    text: 'text-on-surface-variant', bg: 'bg-on-surface-variant', border: 'border-white/10',
    glow: 'bg-white/5',
  },
  'Aerobic Development': {
    icon: 'water_drop', colorHex: '#38BDF8',
    text: 'text-phase-aerobic', bg: 'bg-phase-aerobic', border: 'border-phase-aerobic/30',
    glow: 'bg-phase-aerobic/10',
  },
  'Marathon Build': {
    icon: 'local_fire_department', colorHex: '#F97316',
    text: 'text-phase-build', bg: 'bg-phase-build', border: 'border-phase-build/30',
    glow: 'bg-phase-build/10',
  },
  Taper: {
    icon: 'flight_takeoff', colorHex: '#A855F7',
    text: 'text-phase-taper', bg: 'bg-phase-taper', border: 'border-phase-taper/30',
    glow: 'bg-phase-taper/10',
  },
}

export function phaseMeta(name) {
  return PHASE_META[name] ?? PHASE_META.Break
}

const RUN_TYPES = ['Run', 'TrailRun', 'VirtualRun']

// Planned vs actual run km for weeks [fromWeek, toWeek]
export function buildWeeklyMileage(planWeeks, activities, fromWeek, toWeek) {
  const actuals = {}
  for (const a of activities) {
    if (!RUN_TYPES.includes(a.activity_type)) continue
    actuals[a.week_number] = (actuals[a.week_number] ?? 0) + parseFloat(a.distance_km || 0)
  }
  const byWeek = Object.fromEntries((planWeeks ?? []).map(w => [w.week, w]))
  const out = []
  for (let wk = Math.max(1, fromWeek); wk <= toWeek; wk++) {
    out.push({
      week: `W${wk}`,
      planned: byWeek[wk]?.totalKm ?? 0,
      actual: parseFloat((actuals[wk] ?? 0).toFixed(1)),
    })
  }
  return out
}
