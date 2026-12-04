import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

function normalize(row) {
  const toNum = (val) => {
    const n = parseFloat(val)
    return Number.isNaN(n) ? null : n
  }
  // Session text (e.g. "Tempo: 3×8min @ threshold") wins over the plain "Xkm easy" label
  const fmtRun = (km, session) => {
    if (km === null) return '—'
    return session ? `${km}km · ${session}` : `${km}km easy`
  }
  const fmtKm = (val) => val !== null ? `${val}km` : '—'

  const run1Km = toNum(row.run1_target_km)
  const run2Km = toNum(row.run2_target_km)
  const longRunKm = toNum(row.long_run_target_km)
  const totalKm = Math.round(((run1Km || 0) + (run2Km || 0) + (longRunKm || 0)) * 10) / 10

  return {
    week: row.week_number,
    phaseId: row.phase_id,
    run1: fmtRun(run1Km, row.run1_session),
    run2: fmtRun(run2Km, row.run2_session),
    longRun: fmtRun(longRunKm, row.long_run_session),
    hasSession: Boolean(row.run1_session || row.run2_session || row.long_run_session),
    total: totalKm > 0 ? `${totalKm}km` : '—',
    totalKm,
    targetRunCount: [run1Km, run2Km, longRunKm].filter(v => v !== null).length,
    gym: row.gym_session ?? '—',
    cycling: fmtKm(toNum(row.cycling_target_km)),
    deload: row.is_deload,
    noTargets: totalKm === 0,
    notes: row.notes ?? null,
  }
}

export function usePlanWeeks(maxWeek = 52) {
  const [weeks, setWeeks] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('plan_weeks')
      .select('week_number, phase_id, run1_target_km, run2_target_km, long_run_target_km, total_target_km, run1_session, run2_session, long_run_session, gym_session, cycling_target_km, is_deload, notes')
      .lte('week_number', maxWeek)
      .order('week_number', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data?.length) setWeeks(data.map(normalize))
        setLoading(false)
      })
  }, [maxWeek])

  return { weeks, loading }
}
