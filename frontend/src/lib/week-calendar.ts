// Fork only (FORK.md, "Week card on Home"). The week the Home strip shows, as seven columns: per
// day the muscles it worked (for a small body map), how long it took, and its sets, from the
// workouts and the activities (lib/activities.js) logged that day. Pure, so it is tested without
// a screen; components/WeekCard.jsx draws it.
import { isoOf } from './format.js'
import { loadOfWorkouts } from './muscles.js'
import { activitiesOf, SPORT_LOAD } from './activities.js'
import { hasCompletedWork, isWarmupRow } from './workout-model.js'
import type { ISODate, State, Workout } from '../types/model.ts'

export type Load = Record<string, number>

export interface DayActivity { id: string; sport: string; min: number; title?: string }

export interface WeekDay {
  iso: ISODate
  /** 0 = Sunday, as Date.getDay. */
  dow: number
  /** Day of the month. */
  day: number
  workouts: Workout[]
  activities: DayActivity[]
  /** Effective sets per muscle (lib/muscles.js loadOf), workouts and activities together. */
  load: Load
  ms: number
  sets: number
}

export interface WeekTotals { workouts: number; activities: number; ms: number; sets: number }

// Shading on one scale for the whole week, in effective sets per muscle that day, so a day with
// two sets of curls reads lighter than a leg day rather than each day filling to its own top.
export const DAY_THRESHOLDS = [
  { at: 0, level: 1, exclusive: true },
  { at: 2, level: 2 },
  { at: 4, level: 3 },
  { at: 7, level: 4 },
]

const num = (v: unknown): number => (Number(v) > 0 ? Number(v) : 0)

/** What one activity asks of the muscles, the way the recovery model reads it (activityStimuli). */
export function activityLoad(a: { sport: string; min: number }): Load {
  const spec = (SPORT_LOAD as Record<string, { sets: number; muscles: Load }>)[a.sport] || SPORT_LOAD.other
  const scale = spec.sets * num(a.min) / 30
  const out: Load = {}
  for (const [slug, w] of Object.entries(spec.muscles)) out[slug] = scale * w
  return out
}

const addLoad = (into: Load, from: Load): void => { for (const [k, v] of Object.entries(from)) into[k] = (into[k] || 0) + num(v) }

/** Working sets ticked off in a workout (warm-ups left out). */
export function setsOf(w: Workout): number {
  let n = 0
  for (const e of Array.isArray(w.entries) ? w.entries : []) {
    for (const s of Array.isArray(e?.sets) ? e.sets : []) if (s && !isWarmupRow(s) && hasCompletedWork(s)) n++
  }
  return n
}

/** A workout's length: its clock when it has one, else the minutes typed into its sets. */
export function msOf(w: Workout): number {
  const span = num(w.end) - num(w.start)
  if (span > 0) return span
  let ms = 0
  for (const e of Array.isArray(w.entries) ? w.entries : []) {
    for (const s of Array.isArray(e?.sets) ? e.sets : []) if (s && hasCompletedWork(s)) ms += num(s.min) * 60e3 + num(s.sec) * 1e3
  }
  return ms
}

/** The seven days from `startISO`, and the week's totals. */
export function weekCalendar(S: State, startISO: ISODate): { days: WeekDay[]; total: WeekTotals } {
  const workouts = (Array.isArray(S?.workouts) ? S.workouts : []).filter(Boolean)
  const activities = activitiesOf(S) as (DayActivity & { d: ISODate; at?: number })[]
  const total: WeekTotals = { workouts: 0, activities: 0, ms: 0, sets: 0 }
  const days: WeekDay[] = []
  const d = new Date(startISO + 'T12:00:00')
  for (let i = 0; i < 7; i++) {
    const iso = isoOf(d) as ISODate
    const dayWorkouts = workouts.filter(w => w.d === iso).sort((a, b) => num(a.start) - num(b.start))
    const dayActivities = activities.filter(a => a.d === iso)
      .sort((a, b) => num(a.at) - num(b.at))
    const load: Load = {}
    addLoad(load, loadOfWorkouts(dayWorkouts) as Load)
    dayActivities.forEach(a => addLoad(load, activityLoad(a)))
    const ms = dayWorkouts.reduce((n, w) => n + msOf(w), 0) + dayActivities.reduce((n, a) => n + num(a.min) * 60e3, 0)
    const sets = dayWorkouts.reduce((n, w) => n + setsOf(w), 0)
    total.workouts += dayWorkouts.length
    total.activities += dayActivities.length
    total.ms += ms
    total.sets += sets
    days.push({ iso, dow: d.getDay(), day: d.getDate(), workouts: dayWorkouts, activities: dayActivities, load, ms, sets })
    d.setDate(d.getDate() + 1)
  }
  return { days, total }
}

/** "1:05" for an hour and five minutes, "45m" under an hour: short enough for a seventh of a phone. */
export function shortDur(ms: number): string {
  const m = Math.round(num(ms) / 60000)
  if (m < 1) return ''
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}
