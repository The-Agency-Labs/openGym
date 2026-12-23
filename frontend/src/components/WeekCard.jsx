import { useMemo } from 'react'
import { t, tn } from '../lib/i18n.js'
import { DAYS, DAYN, fmtDur, todayISO } from '../lib/format.js'
import { MUSCLE_NAME, rankOf } from '../lib/muscles.js'
import { KIND_LABEL } from '../lib/cardio-goals.js'
import { distUnitOf, fmtDist } from '../lib/distance.js'
import { LANES, weekCalendar, shortDur, DAY_THRESHOLDS } from '../lib/week-calendar.ts'
import { dayOverrideSheet, workoutDetailSheet } from '../sheets.jsx'
import BodyMap from './BodyMap.jsx'
import CardHead from './CardHead.jsx'
import Icon from './Icon.jsx'
import './WeekCard.css'

const LANE = { strength: ['Strength', 'dumbbell'], cardio: ['Cardio', 'figureRun'], mobility: ['Mobility', 'stretch'] }

// What a lane holds, of a day or of the week, in the unit it is measured in.
function amounts(lane, { load, sets, min, km }, unit) {
  const time = min ? fmtDur(min * 60e3) : null
  const count = sets ? tn('{0} set', '{0} sets', sets) : null
  if (lane === 'strength') return [count, time && `${t('Climbing')} ${time}`, ...rankOf(load).worked.slice(0, 3).map(m => t(MUSCLE_NAME[m]))].filter(Boolean)
  return [time, ...Object.entries(km).map(([kind, v]) => `${t(KIND_LABEL[kind])} ${fmtDist(v, unit)}`), count].filter(Boolean)
}

// Fork only (FORK.md, "Week card on Home"). The week the strip above shows, in three lanes over the
// same seven days: strength as a body map and its sets, cardio and mobility as bars of minutes. A
// day is one button over all three; it opens the workout it holds, or the day's sheet when there is
// more than one thing on it (or nothing). The arrows on the strip move this too.
export default function WeekCard({ S, start, label }) {
  const week = useMemo(() => weekCalendar(S, start), [S.workouts, S.activities, S.recoverySessions, S.customEx, start]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!S.workouts?.length && !week.sessions) return null
  const { days, lanes, sessions, ms } = week
  const today = todayISO(), unit = distUnitOf(S)
  const sub = sessions
    ? [tn('{0} session', '{0} sessions', sessions), ms >= 60000 ? fmtDur(ms) : null].filter(Boolean).join(' · ')
    : t('Nothing logged yet')
  const name = day => [t(DAYN[day.dow]), day.day, ...(day.sessions
    ? LANES.map(lane => [lane, amounts(lane, day.lanes[lane], unit)]).filter(([, a]) => a.length).map(([lane, a]) => `${t(LANE[lane][0])}: ${a.join(', ')}`)
    : [t('Rest')])].join(', ')
  const open = day => (day.sessions === 1 && day.workouts.length ? workoutDetailSheet(day.workouts[0]) : dayOverrideSheet(day.iso))
  return <div className="card week-card">
    <CardHead icon="calendar" title={label} sub={sub} />
    <div className="wk-cal">
      <div className="wk-row" aria-hidden="true">
        {days.map(day => <span key={day.iso} className={'wk-date' + (day.iso === today ? ' today' : '')}>
          <span className="lbl">{t(DAYS[day.dow])}</span><span className="num">{day.day}</span>
        </span>)}
      </div>
      {LANES.map(lane => {
        const most = Math.max(...days.map(day => day.lanes[lane].min))
        const total = amounts(lane, lanes[lane], unit)
        return <div className={'wk-lane ' + lane} key={lane}>
          <div className="wk-lane-h"><Icon name={LANE[lane][1]} /><b>{t(LANE[lane][0])}</b>
            <span>{total.map(x => x.replace(/ /g, '\u00a0')).join(' · ') || (lane === 'strength' ? tn('{0} set', '{0} sets', 0) : t('{0} min', 0))}</span></div>
          <div className="wk-row" aria-hidden="true">
            {days.map(day => {
              const { load, sets, min } = day.lanes[lane]
              const any = sets + min > 0
              return <span key={day.iso} className={'wk-cell' + (any ? '' : ' rest') + (day.iso > today ? ' future' : '')}>
                {lane === 'strength'
                  ? <BodyMap className="bm-mini" load={load} thresholds={DAY_THRESHOLDS} body={S.body} />
                  : <span className="wk-bar"><i style={any ? { height: `${Math.max(12, min / (most || 1) * 100)}%` } : undefined} /></span>}
                <span className="wk-n">{lane === 'strength' ? sets || shortDur(min) : shortDur(min) || (sets ? `${sets}×` : '')}</span>
              </span>
            })}
          </div>
        </div>
      })}
      <div className="wk-row wk-days">
        {days.map(day => <button type="button" key={day.iso} aria-label={name(day)} onClick={() => open(day)} />)}
      </div>
    </div>
  </div>
}
