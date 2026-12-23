// Fork only (FORK.md, "Week card on Home"). The week the Home strip shows, as seven days in three
// lanes: strength, cardio and mobility, each measured in what is really known of it. A workout is
// split by its exercises, so nothing counts in two lanes. Pure, so it is tested without a screen;
// components/WeekCard.jsx draws it.
import { isoOf } from './format.js'
import { loadOfWorkouts } from './muscles.js'
import { activitiesOf } from './activities.js'
import { recoverySessionsOf } from './recovery-sessions.js'
import { exerciseType } from './health-connect.js'
import { entryCardio, kindOfEntry, kindOfSport, unitsOf } from './cardio-goals.js'
import { hasCompletedWork, isSideSet, isWarmupRow } from './workout-model.js'
import type { ISODate, State, Workout } from '../types/model.ts'

export type Load = Record<string, number>
export const LANES = ['strength', 'cardio', 'mobility'] as const
export type Lane = typeof LANES[number]

type Entry = Workout['entries'][number]
interface Activity { d: ISODate; sport: string; min: number; km?: number; at?: number; title?: string }
interface Recovery { d: ISODate; kind: string; min: number }

/** What one lane holds, of a day or of the week. */
export interface Work {
  /** Effective sets per muscle (lib/muscles.js loadOf). Strength only. */
  load: Load
  /** Working sets; in cardio and mobility only the ones nobody timed. */
  sets: number
  /** Measured time in whole minutes. Strength has none: lifting is counted in sets. */
  min: number
  /** Kilometres per kind (cardio-goals.js KIND_LABEL): a run and a ride never add up to one distance. */
  km: Record<string, number>
}

export interface WeekDay {
  iso: ISODate
  /** 0 = Sunday, as Date.getDay. */
  dow: number
  /** Day of the month. */
  day: number
  workouts: Workout[]
  /** Workouts, activities and mobility sessions. */
  sessions: number
  lanes: Record<Lane, Work>
}

export interface Week { days: WeekDay[]; lanes: Record<Lane, Work>; sessions: number; ms: number }

// Shading on one scale for the whole week, in effective sets per muscle that day, so a day with
// two sets of curls reads lighter than a leg day rather than each day filling to its own top.
export const DAY_THRESHOLDS = [
  { at: 0, level: 1, exclusive: true },
  { at: 2, level: 2 },
  { at: 4, level: 3 },
  { at: 7, level: 4 },
]

const num = (v: unknown): number => (Number(v) > 0 ? Number(v) : 0)

const add = (into: Load, from: Load): void => { for (const [k, v] of Object.entries(from)) into[k] = (into[k] || 0) + num(v) }
const blank = (): Work => ({ load: {}, sets: 0, min: 0, km: {} })
const lanes = (): Record<Lane, Work> => ({ strength: blank(), cardio: blank(), mobility: blank() })

const SAYS_MOBILITY = /stretch|mobility|yoga/i

/** Which lane an exercise of a workout is: upstream's own answer (health-connect.js exerciseType, by
 *  the catalogue's category). One of your own has no category, so there its name may say it, or the
 *  name of the workout, or its routine's name or folder. In a workout of several routines only the
 *  one the exercise came from (`rid`) speaks for it. */
export function laneOf(e: Entry, w: Workout, S: State): Lane {
  const type = exerciseType(e)
  if (type === 'yoga' || type === 'flexibility') return 'mobility'
  if (type !== 'strength_training') return 'cardio'
  const own = (Array.isArray(S.customEx) ? S.customEx as { id: string; n?: string; cat?: string }[] : []).find(c => c?.id === e.id)
  if (!own || own.cat) return 'strength'
  const ids = w.routineIds ?? [w.routineId]
  const several = ids.length > 1
  const from = (S.routines || []).filter(r => r && (several ? r.id === e.rid : ids.includes(r.id)))
  const names = [own.n, several ? '' : w.name, ...from.flatMap(r => [r.name, r.folder])]
  return names.some(n => SAYS_MOBILITY.test(n || '')) ? 'mobility' : 'strength'
}

/** Which lane an activity is, by upstream's kind (lib/activities.js): every sport is cardio. */
export const laneOfSport = (sport: string): 'cardio' | 'mobility' => (sport === 'yoga' ? 'mobility' : 'cardio')

const workRows = (e: Entry) => (Array.isArray(e?.sets) ? e.sets : []).filter(s => s && !isWarmupRow(s) && hasCompletedWork(s))
// Seconds somebody measured in one set, both sides of a per-side one.
const secOf = (s: ReturnType<typeof workRows>[number]): number =>
  (isSideSet(s) ? [s.sides?.L, s.sides?.R].filter(x => x && x.done !== false) : [s])
    .reduce((n, x) => n + num(x?.min) * 60 + num(x?.sec), 0)

/** Puts one workout into the day's lanes, exercise by exercise. */
function addWorkout(day: Record<Lane, Work>, w: Workout, S: State): void {
  const entries = (Array.isArray(w.entries) ? w.entries : []).filter(e => workRows(e).length)
  const by: Record<Lane, Entry[]> = { strength: [], cardio: [], mobility: [] }
  entries.forEach(e => by[laneOf(e, w, S)].push(e))
  day.strength.sets += by.strength.reduce((n, e) => n + workRows(e).length, 0)
  add(day.strength.load, loadOfWorkouts([{ ...w, entries: by.strength }]) as Load)
  for (const lane of ['cardio', 'mobility'] as const) {
    const rows = by[lane].flatMap(workRows)
    if (!rows.length) continue
    const sec = rows.reduce((n, s) => n + secOf(s), 0)
    // The clock belongs to a lane only when the whole workout does. A stretch routine is as long as
    // its clock says; cardio is the minutes typed in, as Stats counts it, and the clock without them.
    const clock = by[lane].length === entries.length ? (num(w.end) - num(w.start)) / 1000 : 0
    const whole = clock > 0 && (lane === 'mobility' || !sec)
    day[lane].min += minutes(whole ? clock : sec)
    if (!whole) day[lane].sets += rows.filter(s => !secOf(s)).length
  }
  by.cardio.forEach(e => addKm(day.cardio, kindOfEntry(e, S), entryCardio(e).km))
}

const minutes = (sec: number): number => (sec > 0 ? Math.max(1, Math.round(sec / 60)) : 0)
function addKm(work: Work, kind: string | null, km: unknown): void {
  if (kind && num(km) && unitsOf(kind).includes('km')) add(work.km, { [kind]: num(km) })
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
export function weekCalendar(S: State, startISO: ISODate): Week {
  const workouts = (Array.isArray(S?.workouts) ? S.workouts : []).filter(Boolean)
  const activities = activitiesOf(S) as Activity[]
  // Upstream's recovery kind 'stretch' is the one it calls Mobility; a sauna or an easy walk is rest.
  const mobility = (recoverySessionsOf(S) as Recovery[]).filter(r => r.kind === 'stretch')
  const week: Week = { days: [], lanes: lanes(), sessions: 0, ms: 0 }
  const d = new Date(startISO + 'T12:00:00')
  for (let i = 0; i < 7; i++) {
    const iso = isoOf(d) as ISODate
    const on = <T extends { d?: string }>(list: T[]) => list.filter(x => x.d === iso)
    const day: WeekDay = { iso, dow: d.getDay(), day: d.getDate(), workouts: on(workouts), sessions: 0, lanes: lanes() }
    const timed = [...on(activities), ...on(mobility)]
    day.sessions = day.workouts.length + timed.length
    day.workouts.forEach(w => addWorkout(day.lanes, w, S))
    for (const a of on(activities)) {
      const lane = laneOfSport(a.sport)
      day.lanes[lane].min += minutes(num(a.min) * 60)
      if (lane === 'cardio') addKm(day.lanes.cardio, kindOfSport(a.sport), a.km)
    }
    for (const r of on(mobility)) day.lanes.mobility.min += r.min
    for (const lane of LANES) {
      const from = day.lanes[lane], into = week.lanes[lane]
      add(into.load, from.load)
      add(into.km, from.km)
      into.sets += from.sets
      into.min += from.min
    }
    week.sessions += day.sessions
    week.ms += day.workouts.reduce((n, w) => n + msOf(w), 0) + timed.reduce((n, a) => n + num(a.min) * 60e3, 0)
    week.days.push(day)
    d.setDate(d.getDate() + 1)
  }
  return week
}

/** "1:05" for an hour and five minutes, "45m" under an hour: short enough for a seventh of a phone. */
export const shortDur = (m: number): string =>
  (m < 1 ? '' : m < 60 ? `${m}m` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`)
