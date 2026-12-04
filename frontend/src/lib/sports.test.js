import { describe, it, expect } from 'vitest'
import { SPORTS_LIST, sportOfTitle, creditOf, profileOf, musclesOfSport, statsOf, CREDIT_CAP, sportById } from './sports.ts'
import { MUSCLES } from './muscles.js'
import { SPORTS as KINDS, SPORT_LOAD } from './activities.js'
import { hasArt } from '../components/SportArt.jsx'

describe('sports catalogue', () => {
  it('names real muscles and real upstream kinds, and draws every sport', () => {
    for (const sp of SPORTS_LIST) {
      expect(KINDS, sp.id).toContain(sp.kind)
      for (const m of Object.keys(sp.muscles)) expect(MUSCLES, sp.id + ' ' + m).toContain(m)
      expect(hasArt(sp.art), sp.id).toBe(true)
      expect(sp.desc).not.toMatch(/—/)   // no em dashes in user-facing text
    }
    expect(new Set(SPORTS_LIST.map(s => s.id)).size).toBe(SPORTS_LIST.length)
  })

  it('reads a title as its sport, by name or a common other word', () => {
    expect(sportOfTitle('Volleyball')?.id).toBe('volleyball')
    expect(sportOfTitle('  ping pong ')?.id).toBe('table-tennis')
    expect(sportOfTitle('Football')?.id).toBe('soccer')
    expect(sportOfTitle('Evening run with Sam')).toBeNull()
    expect(sportOfTitle('')).toBeNull()
  })

  it('credits cautiously: well under upstream recovery load, and capped per session', () => {
    for (const sp of SPORTS_LIST) {
      const upstreamPerHour = (SPORT_LOAD[sp.kind] || SPORT_LOAD.other).sets * 2
      expect(sp.perHour, sp.id).toBeLessThanOrEqual(upstreamPerHour * 0.6)
    }
    const hour = creditOf({ title: 'Volleyball', sport: 'ball', min: 60 })
    expect(hour.quadriceps).toBe(2)
    expect(hour.forearm).toBeCloseTo(0.6)
    const marathon = creditOf({ title: 'Hiking', sport: 'hike', min: 600 })
    expect(Math.max(...Object.values(marathon))).toBe(CREDIT_CAP)
    expect(creditOf({ title: 'Yoga', min: 0 })).toEqual({})
  })

  it('credits an unnamed activity by its kind, lower still', () => {
    expect(profileOf({ sport: 'ball' }).perHour).toBeLessThan(sportById('basketball').perHour)
    expect(Object.keys(creditOf({ sport: 'other', min: 60 })).length).toBeGreaterThan(0)
  })

  it('splits primary and secondary muscles', () => {
    const { primary, secondary } = musclesOfSport(sportById('climbing'))
    expect(primary[0]).toBe('forearm')
    expect(secondary).toContain('abs')
  })

  it('totals your history of one sport, month by month', () => {
    const acts = [
      { title: 'Volleyball', d: '2026-11-10', min: 90 }, { title: 'volleyball', d: '2026-12-01', min: 60 },
      { title: 'Tennis', d: '2026-12-02', min: 45 }, { title: 'Volleyball', d: '2025-01-01', min: 30 },
    ]
    const st = statsOf(acts, sportById('volleyball'), '2026-12-03')
    expect(st).toMatchObject({ sessions: 3, minutes: 180, longest: 90, last: '2026-12-01' })
    expect(st.byMonth.map(b => b.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
    expect(st.byMonth.slice(-2).map(b => b.minutes)).toEqual([90, 60])
  })
})
