import { describe, it, expect } from 'vitest'
import { LANES, laneOf, laneOfSport, shortDur, weekCalendar } from './week-calendar.ts'

const START = '2026-11-30'
const at = (d, h, m = 0) => new Date(`${d}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime()
// Catalogue ids: 0025 bench press, 3666 incline treadmill walk, 1511 hamstring stretch.
const bench = { id: '0025', sets: [{ w: 40, r: 10, done: true, phase: 'warmup' }, { w: 60, r: 8, done: true }, { w: 60, r: 8, done: true }, { w: 60, r: 8, done: false }] }
const walk = { id: '3666', target: { mode: 'cardio' }, sets: [{ min: 20, speed: 6, done: true }] }
const stretch = (...sec) => ({ id: '1511', target: { mode: 'time' }, sets: sec.map(s => ({ sec: s, done: true })) })
const workout = (d, min, ...entries) => ({ id: 'w' + d + min, d, start: at(d, 18), end: at(d, 18, min), entries })
const lanesOf = (S, i = 0) => weekCalendar(S, START).days[i].lanes

describe('week calendar', () => {
  it('lays out seven days from the start', () => {
    const { days, sessions } = weekCalendar({ workouts: [workout(START, 50, bench), workout('2026-12-09', 50, bench)] }, START)
    expect(days.map(d => d.iso)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(days[0].dow).toBe(1)
    expect(days.map(d => d.sessions)).toEqual([1, 0, 0, 0, 0, 0, 0])
    expect(sessions).toBe(1)
  })

  it('splits one workout by its exercises, and claims no time nobody measured', () => {
    const day = lanesOf({ workouts: [workout(START, 59, bench, walk, stretch(45, 45, 0))] })
    expect(day.strength).toMatchObject({ sets: 2, min: 0 })
    expect(day.strength.load.chest).toBeGreaterThan(0)
    expect(day.strength.load).toEqual(lanesOf({ workouts: [workout(START, 59, bench)] }).strength.load)
    expect(day.cardio).toMatchObject({ load: {}, sets: 0, min: 20 })
    expect(day.cardio.km.walk).toBeCloseTo(2)
    // Two timed holds, and one done without a time: that one is a set, not a guess.
    expect(day.mobility).toEqual({ load: {}, sets: 1, min: 2, km: {} })
  })

  it('gives a workout’s clock to a lane only when the whole workout is that lane', () => {
    expect(lanesOf({ workouts: [workout(START, 12, stretch(45, 0))] }).mobility).toMatchObject({ min: 12, sets: 0 })
    // Cardio counts the minutes typed in, as Stats does, and the clock only without them.
    expect(lanesOf({ workouts: [workout(START, 30, walk)] }).cardio.min).toBe(20)
    expect(lanesOf({ workouts: [workout(START, 30, { ...walk, sets: [{ done: true }] })] }).cardio).toMatchObject({ min: 30, sets: 0 })
  })

  it('counts both sides of a per-side hold', () => {
    const sides = { L: { sec: 60, done: true }, R: { sec: 60, done: true } }
    expect(lanesOf({ workouts: [workout(START, 40, bench, { ...stretch(), sets: [{ done: true, sides }] })] }).mobility.min).toBe(2)
  })

  it('puts activities and mobility sessions in their lane', () => {
    const { days, lanes } = weekCalendar({
      workouts: [],
      activities: {
        a: { d: START, sport: 'run', min: 32, km: 5.2, src: 'manual', _ts: 1 },
        b: { d: START, sport: 'ride', min: 30, km: 12, src: 'manual', _ts: 1 },
        c: { d: START, sport: 'climb', min: 75, title: 'Bouldering', src: 'manual', _ts: 1 },
        gone: { _ts: 3 },
      },
      recoverySessions: { r: { d: START, kind: 'stretch', min: 10, _ts: 1 }, s: { d: START, kind: 'sauna', min: 15, _ts: 1 } },
    }, START)
    expect(days[0].sessions).toBe(4)
    expect(lanes.cardio).toMatchObject({ load: {}, min: 137, km: { run: 5.2, ride: 12 } })
    expect(lanes.strength).toEqual({ load: {}, sets: 0, min: 0, km: {} })
    expect(lanes.mobility.min).toBe(10)
  })

  it('totals exactly what the days show', () => {
    const { days, lanes } = weekCalendar({ workouts: [workout(START, 59, bench, stretch(50)), workout('2026-12-02', 59, bench, stretch(50))] }, START)
    for (const lane of LANES) {
      expect(lanes[lane].min).toBe(days.reduce((n, d) => n + d.lanes[lane].min, 0))
      expect(lanes[lane].sets).toBe(days.reduce((n, d) => n + d.lanes[lane].sets, 0))
    }
  })

  it('sorts exercises and sports by upstream’s kinds', () => {
    expect([bench, walk, stretch(30)].map(e => laneOf(e, {}, {}))).toEqual(LANES)
    expect(['climb', 'run', 'ball', 'other', 'yoga'].map(laneOfSport)).toEqual(['cardio', 'cardio', 'cardio', 'cardio', 'mobility'])
    const S = { customEx: [{ id: 'c1', n: 'Couch stretch' }, { id: 'c2', n: 'My press' }] }
    expect(laneOf({ id: 'c1', sets: [] }, {}, S)).toBe('mobility')
    expect(laneOf({ id: 'c2', sets: [] }, {}, S)).toBe('strength')
  })

  describe('exercises of your own in a stretch routine', () => {
    const customEx = [{ id: 'c1', n: 'Pigeon' }, { id: 'c2', n: 'Foam roller, upper back' }, { id: 'c3', n: 'Sled drag' }]
    const own = (id, rid) => ({ id, rid, sets: [{ sec: 60, done: true }] })
    const plank = { id: '0463', sets: [{ sec: 60, done: true }] }
    const S = (w, ...routines) => ({ customEx, routines, workouts: [{ ...workout(START, 14, ...w.entries), ...w }] })

    it('are mobility by the workout’s name, or its routine’s name or folder', () => {
      const w = { routineIds: ['r1'], name: 'Morning', entries: [own('c1', 'r1'), own('c2', 'r1')] }
      const mobility = (...args) => lanesOf(S(...args)).mobility.min
      expect(mobility({ ...w, name: 'Morning stretch' })).toBe(14)
      expect(mobility(w, { id: 'r1', name: 'Yoga flow', ex: [] })).toBe(14)
      expect(mobility(w, { id: 'r1', name: 'Morning', folder: 'Mobility', ex: [] })).toBe(14)
      expect(mobility({ ...w, routineIds: undefined, routineId: 'r1' }, { id: 'r1', name: 'Stretches', ex: [] })).toBe(14)
      expect(mobility(w, { id: 'r1', name: 'Morning', folder: null, ex: [] })).toBe(0)
    })

    it('leave a catalogue exercise in its own lane', () => {
      const day = lanesOf(S({ name: 'Mobility', entries: [own('c1'), plank] }))
      expect(day.strength.sets).toBe(1)
      expect(day.mobility).toMatchObject({ min: 1, sets: 0 })
    })

    it('go by their own routine when a workout joins several', () => {
      const day = lanesOf(S({ routineIds: ['r1', 'r2'], name: 'Legs + Morning stretch', entries: [bench, own('c3', 'r1'), own('c1', 'r2'), own('c2', 'r2')] },
        { id: 'r1', name: 'Legs', ex: [] }, { id: 'r2', name: 'Morning stretch', ex: [] }))
      expect(day.strength.sets).toBe(3)
      expect(day.mobility).toMatchObject({ min: 2, sets: 0 })
    })
  })

  it('writes short durations', () => {
    expect([0, 45, 65].map(shortDur)).toEqual(['', '45m', '1:05'])
  })
})
