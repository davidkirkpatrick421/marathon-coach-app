import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { phases as fallbackPhases, weekOfDate, getCurrentWeek } from '../lib/data.js'

// "May–Aug 2026" within one year, "Nov 2026–Jan 2027" across years
function fmtRange(startStr, endStr) {
  const s = new Date(startStr), e = new Date(endStr)
  const mon = (d) => d.toLocaleDateString('en-GB', { month: 'short' })
  return s.getFullYear() === e.getFullYear()
    ? `${mon(s)}–${mon(e)} ${e.getFullYear()}`
    : `${mon(s)} ${s.getFullYear()}–${mon(e)} ${e.getFullYear()}`
}

function withStatus(list) {
  const current = getCurrentWeek()
  return list.map(p => ({
    ...p,
    status: current > p.endWeek ? 'past' : current >= p.startWeek ? 'active' : 'upcoming',
    active: current >= p.startWeek && current <= p.endWeek,
  }))
}

function normalize(row) {
  const startWeek = weekOfDate(row.start_date)
  const endWeek = weekOfDate(row.end_date)
  return {
    id: row.id,
    number: row.phase_number,
    name: row.name,
    goal: row.goal,
    startDate: row.start_date,
    endDate: row.end_date,
    startWeek,
    endWeek,
    weeks: `${startWeek}–${endWeek}`,
    dates: fmtRange(row.start_date, row.end_date),
  }
}

// Phases from plan_phases with date-derived status; static fallback while loading / on error
export function usePlanPhases() {
  const [phases, setPhases] = useState(() => withStatus(fallbackPhases))

  useEffect(() => {
    supabase
      .from('plan_phases')
      .select('id, phase_number, name, start_date, end_date, goal')
      .order('phase_number', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data?.length) setPhases(withStatus(data.map(normalize)))
      })
  }, [])

  const current = phases.find(p => p.active) ?? phases[phases.length - 1]
  return { phases, current }
}
