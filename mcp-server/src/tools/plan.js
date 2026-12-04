import { z } from 'zod'
import supabase from '../db/supabase.js'

const PLAN_START = new Date('2026-05-04')
const RUN_TYPES = ['Run', 'TrailRun', 'VirtualRun']

function currentWeekNumber() {
  return Math.max(1, Math.floor((Date.now() - PLAN_START.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1)
}

function weekDates(weekNum) {
  const start = new Date(PLAN_START.getTime() + (weekNum - 1) * 7 * 24 * 60 * 60 * 1000)
  const end = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000)
  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  }
}

function formatWeek(w) {
  const { start, end } = weekDates(w.week_number)
  return {
    week: w.week_number,
    dates: `${start} – ${end}`,
    isDeload: w.is_deload ?? false,
    targets: {
      totalKm: parseFloat(w.total_target_km ?? 0),
      run1Km: w.run1_target_km != null ? parseFloat(w.run1_target_km) : null,
      run2Km: w.run2_target_km != null ? parseFloat(w.run2_target_km) : null,
      longRunKm: w.long_run_target_km != null ? parseFloat(w.long_run_target_km) : null,
      run1Session: w.run1_session ?? null,
      run2Session: w.run2_session ?? null,
      longRunSession: w.long_run_session ?? null,
      gymSession: w.gym_session ?? null,
      cyclingKm: w.cycling_target_km != null ? parseFloat(w.cycling_target_km) : null,
    },
    notes: w.notes ?? null,
  }
}

function weekOfDate(dateStr) {
  return Math.floor((new Date(dateStr + 'T00:00:00Z').getTime() - PLAN_START.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1
}

// Phases live in plan_phases; week ranges are derived from their dates
async function fetchPhases() {
  const { data } = await supabase
    .from('plan_phases')
    .select('phase_number, name, start_date, end_date')
    .order('phase_number')
  return (data ?? []).map(p => ({
    phase: p.phase_number,
    name: p.name,
    startWeek: weekOfDate(p.start_date),
    endWeek: weekOfDate(p.end_date),
  }))
}

export function registerPlanTools(server) {

  server.tool(
    'get_upcoming_weeks',
    'Returns all remaining weeks of the current training phase (at least 4 weeks ahead, crossing into the next phase if needed), with session descriptions, the next phase, and weeks to race. Use for forward-looking coaching: deload scheduling, long run progression, phase milestone planning. Includes current week actuals so far.',
    {},
    async () => {
      const currentWeek = currentWeekNumber()
      const phases = await fetchPhases()
      const currentPhase = phases.find(p => currentWeek >= p.startWeek && currentWeek <= p.endWeek)
        ?? phases[phases.length - 1]
        ?? { phase: null, name: 'Unknown', startWeek: currentWeek, endWeek: 52 }
      const nextPhase = phases.find(p => p.phase === (currentPhase.phase ?? 0) + 1) ?? null

      const fromWeek = currentWeek + 1
      // Always show at least 4 weeks ahead, crossing into the next phase if needed
      const toWeek = Math.min(52, Math.max(currentPhase.endWeek, currentWeek + 4))

      const [
        { data: upcomingRows, error },
        { data: currentWeekRow },
        { data: currentActuals },
      ] = await Promise.all([
        supabase
          .from('plan_weeks')
          .select('week_number, run1_target_km, run2_target_km, long_run_target_km, total_target_km, run1_session, run2_session, long_run_session, gym_session, cycling_target_km, is_deload, notes')
          .gte('week_number', fromWeek)
          .lte('week_number', toWeek)
          .order('week_number'),
        supabase
          .from('plan_weeks')
          .select('total_target_km, is_deload')
          .eq('week_number', currentWeek)
          .single(),
        supabase
          .from('activities')
          .select('distance_km')
          .eq('week_number', currentWeek)
          .in('activity_type', RUN_TYPES),
      ])

      if (error) return { content: [{ type: 'text', text: `Plan fetch failed: ${error.message}` }] }

      const actualKmSoFar = Math.round(
        (currentActuals ?? []).reduce((sum, a) => sum + parseFloat(a.distance_km ?? 0), 0) * 10
      ) / 10

      const upcoming = (upcomingRows ?? []).map(formatWeek)
      const nextDeload = upcoming.find(w => w.isDeload)
      const longRunProgression = upcoming
        .filter(w => w.targets.longRunKm != null)
        .map(w => ({ week: w.week, longRunKm: w.targets.longRunKm }))

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            phase: {
              number: currentPhase.phase,
              name: currentPhase.name,
              endWeek: currentPhase.endWeek,
              weeksRemaining: currentPhase.endWeek - currentWeek,
            },
            nextPhase: nextPhase ? { number: nextPhase.phase, name: nextPhase.name, startWeek: nextPhase.startWeek } : null,
            race: { date: '2027-05-02', week: 52, weeksToRace: 52 - currentWeek },
            currentWeek: {
              week: currentWeek,
              ...weekDates(currentWeek),
              actualKmSoFar,
              targetKm: currentWeekRow ? parseFloat(currentWeekRow.total_target_km ?? 0) : null,
              isDeload: currentWeekRow?.is_deload ?? false,
            },
            upcomingWeeks: upcoming,
            summary: {
              nextDeloadWeek: nextDeload?.week ?? null,
              weeksUntilDeload: nextDeload ? nextDeload.week - currentWeek : null,
              longRunProgression,
            },
          }, null, 2),
        }],
      }
    }
  )
  server.tool(
    'update_plan_week',
    'Update target distances or notes for a specific training week. Use when a coaching conversation identifies an adjustment is needed — injury recovery, missed week, load correction. Always follow this with log_plan_adjustment to record why.',
    {
      week_number: z.number().int().min(1).max(52).describe('Training plan week number to update'),
      total_target_km: z.number().optional().describe('New total run km target for the week'),
      run1_target_km: z.number().nullable().optional().describe('New Run 1 distance target (km), or null to remove'),
      run2_target_km: z.number().nullable().optional().describe('New Run 2 distance target (km), or null to remove'),
      long_run_target_km: z.number().nullable().optional().describe('New long run distance target (km), or null to remove'),
      run1_session: z.string().nullable().optional().describe('Run 1 session description, e.g. "Tempo: 3×8min @ threshold" (null = plain easy run)'),
      run2_session: z.string().nullable().optional().describe('Run 2 session description (null = plain easy run)'),
      long_run_session: z.string().nullable().optional().describe('Long run description, e.g. "20km — last 5km @ marathon pace" (null = plain easy run)'),
      gym_session: z.string().nullable().optional().describe('Gym session, e.g. "Strength A", "Strength B", "Mobility"'),
      cycling_target_km: z.number().nullable().optional().describe('Cycling target km for the week'),
      is_deload: z.boolean().optional().describe('Mark the week as a deload/recovery week'),
      notes: z.string().optional().describe('Coaching note explaining the adjustment — shown on the dashboard'),
    },
    async (params) => {
      const { week_number, ...fields } = params
      const updates = Object.fromEntries(
        Object.entries(fields).filter(([, v]) => v !== undefined)
      )

      if (Object.keys(updates).length === 0) {
        return { content: [{ type: 'text', text: 'No fields provided to update.' }] }
      }

      const { error } = await supabase
        .from('plan_weeks')
        .update(updates)
        .eq('week_number', week_number)

      if (error) return { content: [{ type: 'text', text: `Plan update failed: ${error.message}` }] }

      const runFields = ['run1_target_km', 'run2_target_km', 'long_run_target_km']
      const runFieldChanged = runFields.some(f => f in updates)

      if (runFieldChanged) {
        const { data: updated } = await supabase
          .from('plan_weeks')
          .select('run1_target_km, run2_target_km, long_run_target_km')
          .eq('week_number', week_number)
          .single()

        const newTotal = (parseFloat(updated.run1_target_km) || 0)
          + (parseFloat(updated.run2_target_km) || 0)
          + (parseFloat(updated.long_run_target_km) || 0)

        await supabase
          .from('plan_weeks')
          .update({ total_target_km: newTotal })
          .eq('week_number', week_number)
      }

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({ success: true, week: week_number, updated: Object.keys(updates) }),
        }],
      }
    }
  )

  server.tool(
    'log_plan_adjustment',
    'Record a permanent log entry for a plan change. Always call this alongside update_plan_week so there is an audit trail of what changed and why.',
    {
      week_number: z.number().int().min(1).max(52).describe('Week the adjustment applies to'),
      adjustment_type: z.enum(['mileage', 'intensity', 'rest', 'phase_extension', 'session_removed', 'session_added']).describe('Category of adjustment'),
      original_plan: z.string().describe('What the plan said before the change'),
      adjusted_plan: z.string().describe('What the plan says after the change'),
      reason: z.string().describe('Why the adjustment was made'),
    },
    async (params) => {
      const { error } = await supabase
        .from('plan_adjustments')
        .insert({
          week_number: params.week_number,
          adjustment_type: params.adjustment_type,
          original_plan: params.original_plan,
          adjusted_plan: params.adjusted_plan,
          reason: params.reason,
        })

      if (error) return { content: [{ type: 'text', text: `Adjustment log failed: ${error.message}` }] }

      return {
        content: [{ type: 'text', text: JSON.stringify({ success: true }) }],
      }
    }
  )
}
