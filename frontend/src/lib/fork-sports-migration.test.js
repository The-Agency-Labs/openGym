import { describe, it, expect } from 'vitest'
import { hasForkSports, migrateForkSports, activityOfForkSport } from './fork-sports-migration.js'
import { activitiesOf } from './activities.js'

const start = new Date('2026-11-24T18:00:00').getTime()
const sportWorkout = (id, d = '2026-11-24', min = 60) => ({
  id: 'w-' + id + d, d, name: 'Evening workout', start, end: start + min * 60e3,
  entries: [{ id, sets: [{ min, speed: 0, done: true, at: start }] }],
})
const lift = { id: 'w-lift', d: '2026-11-25', start, end: start + 3600e3, entries: [{ id: 'bench-press', sets: [{ w: 60, r: 8, done: true }] }] }

describe('fork sports migration', () => {
  it('turns a sport-only workout into an activity named after the sport', () => {
    const s = { workouts: [sportWorkout('sport-volleyball'), lift] }
    expect(migrateForkSports(s, 1000)).toBe(1)
    expect(s.workouts).toEqual([lift])
    const [a] = activitiesOf(s)
    expect(a).toMatchObject({ d: '2026-11-24', sport: 'ball', min: 60, at: start, title: 'Volleyball', src: 'manual' })
    expect(s.activityStreak).toBe(true)
  })

  it('maps known sports and falls back to other', () => {
    expect(activityOfForkSport(sportWorkout('sport-badminton')).sport).toBe('racket')
    expect(activityOfForkSport(sportWorkout('sport-spikeball')).sport).toBe('other')
    expect(activityOfForkSport(sportWorkout('sport-spikeball')).title).toBe('Spikeball')
  })

  it('gives the same id on every device, and keeps one already there or removed', () => {
    const a = activityOfForkSport(sportWorkout('sport-tennis'))
    expect(activityOfForkSport(sportWorkout('sport-tennis')).id).toBe(a.id)
    const removed = { [a.id]: { _ts: 5 } }
    const s = { workouts: [sportWorkout('sport-tennis')], activities: removed }
    expect(migrateForkSports(s)).toBe(1)
    expect(s.workouts).toEqual([])
    expect(s.activities[a.id]).toEqual({ _ts: 5 })
  })

  it('leaves a workout that mixes a sport with lifts, and keeps the streak choice', () => {
    const mixed = { ...lift, entries: [...lift.entries, ...sportWorkout('sport-golf').entries] }
    const s = { workouts: [mixed], activityStreak: false }
    expect(hasForkSports(s)).toBe(false)
    expect(migrateForkSports(s)).toBe(0)
    expect(s.workouts).toEqual([mixed])
    const t = { workouts: [sportWorkout('sport-golf')], activityStreak: false }
    migrateForkSports(t)
    expect(t.activityStreak).toBe(false)
  })

  it('has nothing to do once converted', () => {
    const s = { workouts: [sportWorkout('sport-hockey')] }
    migrateForkSports(s)
    expect(hasForkSports(s)).toBe(false)
  })

  it('turns an emptied workout from a sport-only routine into its activity, and drops the routine and its pins', () => {
    const vb = { id: 'rv', name: 'Volleyball Runs', ex: [{ id: 'sport-volleyball', sets: 1, min: 120 }] }
    const legs = { id: 'rl', name: 'Legs', ex: [{ id: '0043', sets: 3 }] }
    const empty = { id: 'w1', d: '2026-12-01', name: 'Volleyball Runs', routineIds: ['rv'], start, end: start + 120 * 60e3, entries: [] }
    const s = { workouts: [empty, lift], routines: [vb, legs], dayPlan: { '2026-11-10': 'rv', '2026-11-16': 'rest', '2026-12-08': ['rv', 'rl'] }, rotation: { sequence: ['rl'] } }
    expect(hasForkSports(s)).toBe(true)
    expect(migrateForkSports(s)).toBe(2)
    expect(s.workouts).toEqual([lift])
    expect(activitiesOf(s)[0]).toMatchObject({ d: '2026-12-01', title: 'Volleyball', sport: 'ball', min: 120 })
    expect(s.routines).toEqual([legs])
    expect(s.dayPlan).toEqual({ '2026-11-16': 'rest', '2026-12-08': ['rl'] })
    expect(hasForkSports(s)).toBe(false)
  })

  it('keeps a sport-only routine the rotation still uses', () => {
    const vb = { id: 'rv', ex: [{ id: 'sport-volleyball' }] }
    const s = { workouts: [], routines: [vb], rotation: { sequence: ['rv'] } }
    expect(hasForkSports(s)).toBe(false)
    expect(migrateForkSports(s)).toBe(0)
    expect(s.routines).toEqual([vb])
  })
})
