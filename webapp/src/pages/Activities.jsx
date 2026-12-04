import { useMemo } from 'react'
import { useActivities } from '../hooks/useActivities.js'
import { usePlanWeeks } from '../hooks/usePlanWeeks.js'
import { getCurrentWeek, RACE_WEEK } from '../lib/data.js'
import { buildWeeklyMileage } from '../lib/plan.js'
import ActivityFeed from '../components/ActivityFeed.jsx'
import MileageChart from '../components/MileageChart.jsx'
import CadenceChart from '../components/CadenceChart.jsx'

export default function Activities() {
  const { activities, loading } = useActivities(20)

  const { weeks: planWeeks } = usePlanWeeks()

  // Rolling window: last 12 weeks + next 4
  const weeklyData = useMemo(() => {
    const current = getCurrentWeek()
    return buildWeeklyMileage(planWeeks, activities, current - 11, Math.min(current + 4, RACE_WEEK))
  }, [planWeeks, activities])

  const cadenceData = useMemo(() =>
    activities
      .filter(a => a.activity_type === 'Run' && a.avg_cadence)
      .slice(0, 10)
      .reverse()
      .map(a => ({
        date: new Date(a.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        cadence: a.avg_cadence,
      })),
    [activities]
  )

  return (
    <div className="flex flex-col gap-10">

      <section className="flex flex-col gap-2">
        <div className="font-label-mono text-label-mono text-on-surface-variant uppercase tracking-widest">
          Activity Log
        </div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Recent Activities</h1>
      </section>

      <ActivityFeed activities={activities} loading={loading} />

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <MileageChart data={weeklyData} />
        <CadenceChart data={cadenceData} />
      </section>

    </div>
  )
}
