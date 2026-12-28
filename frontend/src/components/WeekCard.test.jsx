// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { dayOverrideSheet, workoutDetailSheet } from '../sheets.jsx'
import WeekCard from './WeekCard.jsx'

vi.mock('../sheets.jsx', () => ({ dayOverrideSheet: vi.fn(), workoutDetailSheet: vi.fn() }))

const w = { id: 'w1', d: '2026-11-30', start: 1, end: 3600e3 + 1, entries: [{ id: '0025', sets: [{ w: 60, r: 8, done: true }] }] }

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  dayOverrideSheet.mockClear(); workoutDetailSheet.mockClear()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

const render = S => act(() => root.render(<WeekCard S={S} start="2026-11-30" label="This week" />))
const buttons = () => [...host.querySelectorAll('.wk-days button')]
const cells = lane => [...host.querySelectorAll(`.wk-lane.${lane} .wk-n`)].map(x => x.textContent)
const walk = { id: '3666', target: { mode: 'cardio' }, sets: [{ min: 20, speed: 6, done: true }] }

describe('WeekCard', () => {
  it('draws strength, cardio and mobility over the same seven days', () => {
    render({ workouts: [{ ...w, entries: [...w.entries, walk] }], recoverySessions: { r: { d: '2026-12-01', kind: 'stretch', min: 10, _ts: 1 } } })
    expect([...host.querySelectorAll('.wk-date .num')].map(x => x.textContent)).toEqual(['30', '1', '2', '3', '4', '5', '6'])
    expect(host.querySelectorAll('.wk-lane.strength .bodymap')).toHaveLength(7)
    expect(cells('strength')).toEqual(['1', '', '', '', '', '', ''])
    expect(cells('cardio')).toEqual(['20m', '', '', '', '', '', ''])
    expect(cells('mobility')).toEqual(['', '10m', '', '', '', '', ''])
    const heads = [...host.querySelectorAll('.wk-lane-h')].map(x => x.textContent.replace(/\u00a0/g, ' '))
    expect(heads).toEqual(['Strength1 set', 'Cardio20 min · Walk 2 km', 'Mobility10 min'])
    expect(host.textContent).toContain('2 sessions')
  })

  it('names each day with everything on it', () => {
    render({ workouts: [{ ...w, entries: [...w.entries, walk] }] })
    expect(buttons()).toHaveLength(7)
    expect(buttons()[0].getAttribute('aria-label')).toMatch(/^Monday, 30, Strength: 1 set, .*Chest.*, Cardio: 20 min, Walk 2 km$/)
    expect(buttons()[1].getAttribute('aria-label')).toBe('Tuesday, 1, Rest')
  })

  it('opens the one workout of a day, or the day sheet', () => {
    render({ workouts: [w] })
    act(() => buttons()[0].click())
    expect(workoutDetailSheet).toHaveBeenCalledWith(w)
    act(() => buttons()[1].click())
    expect(dayOverrideSheet).toHaveBeenCalledWith('2026-12-01')
  })

  // The day buttons are unselectable already, but the words under them are not buttons: on an iPhone a
  // held finger can select those and raise the copy menu over the card.
  it('selects nothing and raises no menu when the card is held', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'WeekCard.css'), 'utf8')
    const rule = css.match(/\.week-card\{([^}]*)\}/)?.[1].split(';')
    expect(rule).toEqual(expect.arrayContaining(['-webkit-user-select:none', 'user-select:none', '-webkit-touch-callout:none']))
  })

  it('draws nothing for a profile that never logged anything', () => {
    render({ workouts: [] })
    expect(host.querySelector('.week-card')).toBeNull()
  })
})
