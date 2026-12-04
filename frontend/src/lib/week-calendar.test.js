import { describe, it, expect } from 'vitest'
import { weekCalendar, shortDur, activityLoad } from './week-calendar.ts'

const at = (d, h) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime()
// 0025 is a catalogue chest exercise (barbell bench press); one warm-up, two work sets done.
const bench = d => ({
  id: 'w' + d, d, start: at(d, 18), end: at(d, 19),
  entries: [{ id: '0025', sets: [{ w: 40, r: 10, done: true, phase: 'warmup' }, { w: 60, r: 8, done: true }, { w: 60, r: 8, done: true }, { w: 60, r: 8, done: false }] }],
})

describe('week calendar', () => {
  it('lays out seven days from the start, with their workouts and activities', () => {
    const S = {
      workouts: [bench('2026-11-30'), bench('2026-12-09')],
      activities: { a1: { d: '2026-12-02', sport: 'ball', min: 90, title: 'Volleyball', src: 'manual', _ts: 1 } },
    }
    const { days, total } = weekCalendar(S, '2026-11-30')
    expect(days.map(d => d.iso)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(days[0].dow).toBe(1)
    expect(days[0].workouts).toHaveLength(1)
    expect(days[0].sets).toBe(2)
    expect(days[0].ms).toBe(3600e3)
    expect(Object.keys(days[0].load).length).toBeGreaterThan(0)
    expect(days[1].workouts).toHaveLength(0)
    expect(days[1].load).toEqual({})
    expect(days[2].activities).toHaveLength(1)
    expect(days[2].ms).toBe(90 * 60e3)
    expect(days[2].load.quadriceps).toBeGreaterThan(0)
    expect(total).toEqual({ workouts: 1, activities: 1, ms: 150 * 60e3, sets: 2 })
  })

  it('reads a removed activity as nothing', () => {
    const { total } = weekCalendar({ workouts: [], activities: { a1: { _ts: 3 } } }, '2026-11-30')
    expect(total.activities).toBe(0)
  })

  it('scales an activity with its minutes', () => {
    expect(activityLoad({ sport: 'run', min: 60 }).calves).toBeCloseTo(2 * activityLoad({ sport: 'run', min: 30 }).calves)
    expect(Object.keys(activityLoad({ sport: 'nope', min: 30 })).length).toBeGreaterThan(0)
  })

  it('writes short durations', () => {
    expect(shortDur(0)).toBe('')
    expect(shortDur(45 * 60e3)).toBe('45m')
    expect(shortDur(65 * 60e3)).toBe('1:05')
  })
})
