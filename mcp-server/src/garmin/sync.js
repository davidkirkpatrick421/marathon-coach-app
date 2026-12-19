import { getGarminClient, clearGarminClient, persistTokens } from './client.js'
import supabase from '../db/supabase.js'

export async function recordSyncStatus({ succeeded, error = null }) {
  const now = new Date().toISOString()
  const update = {
    id: 1,
    last_attempted_at: now,
    ...(succeeded ? { last_succeeded_at: now, last_error: null } : { last_error: error }),
  }
  const { error: dbErr } = await supabase
    .from('garmin_sync_status')
    .upsert(update, { onConflict: 'id' })
  if (dbErr) console.error('[Garmin] Failed to write sync status:', dbErr.message)
}

// Returns metrics, or null when Garmin simply has no data for the day (watch not worn).
// Throws when Garmin can't be reached or every request fails, so the caller can record why.
export async function syncGarminDay(dateStr) {
  const client = await getGarminClient()

  const date = new Date(dateStr + 'T12:00:00Z') // noon UTC avoids timezone edge cases

  // Fetch all three in parallel — partial success is fine
  const [sleepResult, hrvResult, bodyBatteryResult] = await Promise.allSettled([
    client.getSleepData(date),
    client.getHRVData(date),
    client.getBodyBattery(dateStr, dateStr)
  ])

  const sleep = sleepResult.status === 'fulfilled' ? sleepResult.value : null
  const hrv = hrvResult.status === 'fulfilled' ? hrvResult.value : null
  const bodyBattery = bodyBatteryResult.status === 'fulfilled' ? bodyBatteryResult.value : null

  if (sleepResult.status === 'rejected') console.warn(`[Garmin] Sleep failed ${dateStr}:`, sleepResult.reason?.message)
  if (hrvResult.status === 'rejected') console.warn(`[Garmin] HRV failed ${dateStr}:`, hrvResult.reason?.message)
  if (bodyBatteryResult.status === 'rejected') console.warn(`[Garmin] Body battery failed ${dateStr}:`, bodyBatteryResult.reason?.message)

  const results = [sleepResult, hrvResult, bodyBatteryResult]
  if (results.every(r => r.status === 'rejected')) {
    const reason = sleepResult.reason?.message || 'unknown error'
    throw new Error(`All Garmin requests failed for ${dateStr}: ${reason}`)
  }

  // SleepData has restingHeartRate, avgOvernightHrv, and hrvStatus directly
  const bbEntry = Array.isArray(bodyBattery) ? bodyBattery.find(e => e.calendarDate === dateStr) : null

  const metrics = {
    date: dateStr,
    sleep_score:         sleep?.dailySleepDTO?.sleepScores?.overall?.value ?? null,
    sleep_duration_hrs:  sleep?.dailySleepDTO?.sleepTimeSeconds
      ? parseFloat((sleep.dailySleepDTO.sleepTimeSeconds / 3600).toFixed(2))
      : null,
    resting_hr:          sleep?.restingHeartRate ?? null,
    hrv_7day_avg:        hrv?.hrvSummary?.weeklyAvg
      ? Math.round(hrv.hrvSummary.weeklyAvg)
      : null,
    hrv_status:          hrv?.hrvSummary?.status ?? sleep?.hrvStatus ?? null,
    // highBodyBattery = morning peak (charged after sleep); lowBodyBattery = end-of-day minimum
    body_battery_morning: bbEntry?.values?.highBodyBattery ?? null
  }

  const hasData = Object.entries(metrics)
    .filter(([k]) => k !== 'date')
    .some(([, v]) => v !== null)

  if (!hasData) {
    console.log(`[Garmin] No data for ${dateStr} — skipping upsert`)
    return null
  }

  const { error } = await supabase
    .from('garmin_metrics')
    .upsert(metrics, { onConflict: 'date' })

  if (error) throw new Error(`Upsert failed for ${dateStr}: ${error.message}`)

  console.log(`[Garmin] Synced ${dateStr}:`, JSON.stringify(metrics))
  return metrics
}

export async function syncGarminRecent(days = 7) {
  const results = []
  const errors = []

  for (let i = 0; i < days; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]

    try {
      const result = await syncGarminDay(dateStr)
      if (result) results.push(result)
    } catch (err) {
      console.error(`[Garmin] Sync failed for ${dateStr}:`, err.message)
      errors.push(err.message)
      // Clear cached client so the next attempt restores fresh tokens
      clearGarminClient()
      // Same failure on every day is the norm (auth/network) — stop after 2 to avoid hammering Garmin
      if (errors.length >= 2 && results.length === 0) break
    }
  }

  console.log(`[Garmin] Synced ${results.length}/${days} days, ${errors.length} errors`)

  // Persist refreshed tokens whenever Garmin was reachable
  if (results.length > 0 || errors.length === 0) {
    const client = await getGarminClient().catch(() => null)
    if (client) await persistTokens(client)
  }

  // "No data" days (watch not worn) are not failures; only real errors are.
  const succeeded = results.length > 0 || errors.length === 0
  await recordSyncStatus({ succeeded, error: succeeded ? null : errors[0].slice(0, 500) })

  return results
}
