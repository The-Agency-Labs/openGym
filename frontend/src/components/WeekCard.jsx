import { useMemo } from 'react'
import { t, tn } from '../lib/i18n.js'
import { DAYS, DAYN, fmtDur, todayISO } from '../lib/format.js'
import { MUSCLE_NAME, rankOf } from '../lib/muscles.js'
import { weekCalendar, shortDur, DAY_THRESHOLDS } from '../lib/week-calendar.ts'
import { dayOverrideSheet, workoutDetailSheet } from '../sheets.jsx'
import BodyMap from './BodyMap.jsx'
import CardHead from './CardHead.jsx'
import './WeekCard.css'

// Fork only (FORK.md, "Week card on Home"). The week the strip above shows, left to right like a
// calendar: each day a small body map of the muscles it worked (workouts and activities), and how
// long it took. A day off is a faint figure. A day opens the workout it holds, or the day's sheet
// when there is more than one thing on it (or nothing). The arrows on the strip move this too.
export default function WeekCard({ S, start, label }) {
  const { days, total } = useMemo(() => weekCalendar(S, start), [S.workouts, S.activities, start]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!S.workouts?.length && !total.activities) return null
  const today = todayISO()
  // Workouts and activities together are the week's sessions: words every language pack has.
  const sessions = total.workouts + total.activities
  const sub = sessions
    ? [tn('{0} session', '{0} sessions', sessions),
      total.ms >= 60000 ? fmtDur(total.ms) : null,
      total.sets ? tn('{0} set', '{0} sets', total.sets) : null].filter(Boolean).join(' · ')
    : t('Nothing logged yet')
  const open = day => (day.workouts.length === 1 && !day.activities.length ? workoutDetailSheet(day.workouts[0]) : dayOverrideSheet(day.iso))
  return <div className="card week-card">
    <CardHead icon="calendar" title={label} sub={sub} />
    <div className="wk-cal">
      {days.map(day => {
        const active = day.workouts.length + day.activities.length > 0
        const worked = rankOf(day.load).worked.slice(0, 3).map(m => t(MUSCLE_NAME[m]))
        const name = [t(DAYN[day.dow]), day.day, active ? worked.join(', ') : t('Rest'), shortDur(day.ms)].filter(Boolean).join(', ')
        return <button type="button" key={day.iso} aria-label={name}
          className={'wk-cal-day' + (day.iso === today ? ' today' : '') + (active ? '' : ' rest') + (day.iso > today ? ' future' : '')}
          onClick={() => open(day)}>
          <span className="lbl">{t(DAYS[day.dow])}</span>
          <span className="num">{day.day}</span>
          <span className="wk-cal-map"><BodyMap className="bm-mini" load={day.load} thresholds={DAY_THRESHOLDS} body={S.body} aria-hidden="true" /></span>
          <span className="wk-cal-dur">{active ? shortDur(day.ms) || '·' : ''}</span>
        </button>
      })}
    </div>
  </div>
}
