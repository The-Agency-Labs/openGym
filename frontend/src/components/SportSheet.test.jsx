// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { activitiesOf } from '../lib/activities.js'
import { activitySheet, ActivityRow } from './ActivitySheet.jsx'
import { sportSheet, StartSports, SportSearchRow } from './SportSheet.jsx'

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  useStore.setState(s => ({ S: { ...s.S, activities: {} }, user: null }))
})
afterEach(() => { act(() => root.unmount()); host.remove(); useUI.setState({ sheets: [] }) })

// The sheet's content is a function of `close`; render it here.
const open = fn => { act(() => fn()); const top = useUI.getState().sheets.at(-1); act(() => root.render(top.render(() => {}))) }
const click = el => act(() => el.dispatchEvent(new MouseEvent('click', { bubbles: true })))
const byText = (sel, txt) => [...host.querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(txt))

describe('named sports in the log sheet', () => {
  it('logs a picked sport under its name, with upstream kind', () => {
    open(() => activitySheet())
    expect(host.querySelector('.rec-kinds')).not.toBeNull()   // new: Other first, upstream kinds shown
    expect(host.querySelectorAll('.sport-pick').length).toBe(9)   // seven, More, Other
    click(byText('.sport-pick', 'More'))
    click(byText('.sport-pick', 'Volleyball'))
    expect(host.querySelector('.rec-kinds')).toBeNull()
    click(byText('button', 'Save'))
    const [a] = activitiesOf(useStore.getState().S)
    expect(a).toMatchObject({ title: 'Volleyball', sport: 'ball' })
  })

  it('opens preset from a sport page, and shows its pictogram in a row', () => {
    open(() => activitySheet({ sport: 'tennis' }))
    expect(byText('.sport-pick.on', 'Tennis')).toBeTruthy()
    act(() => root.render(<ActivityRow a={{ id: 'x', d: '2026-12-01', sport: 'racket', min: 60, title: 'Tennis' }} />))
    expect(host.querySelector('.sport-tile .sport-art')).not.toBeNull()
  })
})

describe('sport page', () => {
  it('shows the muscles, the cautious credit and your history', () => {
    useStore.setState(s => ({ S: { ...s.S, activities: { a1: { d: '2026-11-20', sport: 'ball', min: 90, title: 'Volleyball', src: 'manual', _ts: 1 } } } }))
    open(() => sportSheet('volleyball'))
    expect(host.querySelector('h3').textContent).toBe('Volleyball')
    expect(host.querySelector('.sport-mus').textContent).toContain('Quads')
    expect(host.querySelector('.sport-credit').textContent).toMatch(/never more than three/)
    expect(host.querySelector('.sport-stats').textContent).toContain('1h 30m')
  })
})

describe('quick ways to log a sport', () => {
  it('Start sheet: your most played sports first, each preset, then any sport', () => {
    useStore.setState(s => ({ S: { ...s.S, activities: {
      a: { d: '2026-11-20', sport: 'ball', min: 90, title: 'Volleyball', src: 'manual', _ts: 1 },
      b: { d: '2026-11-21', sport: 'ball', min: 90, title: 'Volleyball', src: 'manual', _ts: 1 },
      c: { d: '2026-11-22', sport: 'racket', min: 60, title: 'Badminton', src: 'manual', _ts: 1 },
    } } }))
    act(() => root.render(<StartSports close={() => {}} />))
    const rows = [...host.querySelectorAll('.sport-lrow .lrow-t')].map(e => e.textContent)
    expect(rows).toEqual(['Log volleyball', 'Log badminton', 'Another sport'])
    click(host.querySelector('.sport-lrow'))
    const top = useUI.getState().sheets.at(-1)
    act(() => root.render(top.render(() => {})))
    expect(byText('.sport-pick.on', 'Volleyball')).toBeTruthy()
  })

  it('exercise picker: a search naming a sport offers to log it', () => {
    act(() => root.render(<SportSearchRow q="volley" close={() => {}} />))
    expect([...host.querySelectorAll('.sport-search-row .tt')].map(e => e.textContent)).toEqual(['Log volleyball as a sport', 'Log beach volleyball as a sport'])
    act(() => root.render(<SportSearchRow q="be" close={() => {}} />))
    expect(host.querySelector('.sport-search-row')).toBeNull()
  })
})
