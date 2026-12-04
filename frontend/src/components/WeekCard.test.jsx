// @vitest-environment happy-dom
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
const days = () => [...host.querySelectorAll('.wk-cal-day')]

describe('WeekCard', () => {
  it('draws seven days left to right, each with a body map', () => {
    render({ workouts: [w] })
    expect(days()).toHaveLength(7)
    expect(days().map(d => d.querySelector('.num').textContent)).toEqual(['30', '1', '2', '3', '4', '5', '6'])
    expect(host.querySelectorAll('.wk-cal-map .bodymap')).toHaveLength(7)
    expect(days()[0].classList.contains('rest')).toBe(false)
    expect(days()[1].classList.contains('rest')).toBe(true)
    expect(days()[0].querySelector('.wk-cal-dur').textContent).toBe('1:00')
    expect(host.textContent).toContain('1 session')
  })

  it('opens the one workout of a day, or the day sheet', () => {
    render({ workouts: [w] })
    act(() => days()[0].click())
    expect(workoutDetailSheet).toHaveBeenCalledWith(w)
    act(() => days()[1].click())
    expect(dayOverrideSheet).toHaveBeenCalledWith('2026-12-01')
  })

  it('draws nothing for a profile that never logged anything', () => {
    render({ workouts: [] })
    expect(host.querySelector('.week-card')).toBeNull()
  })
})
