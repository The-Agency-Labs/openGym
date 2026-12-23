import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { fmtDate, todayISO, MONTHS } from '../lib/format.js'
import { MUSCLE_NAME } from '../lib/muscles.js'
import { activitiesOf, SPORT_LABEL, SPORT_ICON } from '../lib/activities.js'
import { SPORTS_LIST, sportById, sportOfActivity, musclesOfSport, statsOf, creditOf } from '../lib/sports.ts'
import { activitySheet, ActivityRow } from './ActivitySheet.jsx'
import SportArt from './SportArt.jsx'
import BodyMap from './BodyMap.jsx'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'
import './Sports.css'

// Fork only (FORK.md, "Sports, like exercises"). A sport gets what an exercise has: a picture, the
// muscles it works, what it is, and your own history of it. The words are plain English, not in
// the locale packs (the sports' names and descriptions are this fork's own).

const hm = min => (min >= 60 ? `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m` : `${min} min`)

/** An activity's picture for a list row: the named sport's pictogram, else upstream's icon. */
export function SportGlyph({ a, size = 'sm' }) {
  const sp = sportOfActivity(a)
  if (!sp) return null
  return <span className={'sport-tile ' + size} aria-hidden="true"><SportArt sport={sp.id} /></span>
}

/**
 * The log sheet's sport picker: every named sport as a tile, and "Other" for upstream's kinds.
 * `value` is a sport id or null; `onPick(sport | null)`.
 */
export function SportChooser({ value, onPick, children }) {
  const S = useStore(s => s.S)
  const [q, setQ] = useState('')
  const [other, setOther] = useState(!value)
  const [all, setAll] = useState(false)
  // The sports you play first, then the rest in the list's order.
  const used = useMemo(() => {
    const n = new Map()
    for (const a of activitiesOf(S)) { const sp = sportOfActivity(a); if (sp) n.set(sp.id, (n.get(sp.id) || 0) + 1) }
    return n
  }, [S.activities]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = SPORTS_LIST.filter(sp => !q.trim() || sp.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((x, y) => (used.get(y.id) || 0) - (used.get(x.id) || 0))
  // The log sheet keeps its fields in reach: the first few (yours first, and the one picked), then More.
  const FEW = 7
  const few = list.slice(0, FEW)
  const picked = list.find(sp => sp.id === value)
  const shown = q.trim() || all ? list : picked && !few.includes(picked) ? [...few.slice(0, FEW - 1), picked] : few
  return <>
    <input className="input sport-search" type="search" placeholder="Find a sport" value={q} onChange={e => setQ(e.target.value)} aria-label="Find a sport" />
    <div className="sport-grid" role="radiogroup" aria-label={t('Sport')}>
      {shown.map(sp => <button key={sp.id} type="button" role="radio" aria-checked={value === sp.id}
        className={'sport-pick' + (value === sp.id ? ' on' : '')} onClick={() => { setOther(false); onPick(sp) }}>
        <span className="sport-tile md"><SportArt sport={sp.id} /></span><span>{sp.name}</span>
      </button>)}
      {shown.length < list.length && <button type="button" className="sport-pick" onClick={() => setAll(true)}>
        <span className="sport-tile md"><Icon name="plus" style={{ fontSize: 24 }} /></span><span>More</span>
      </button>}
      <button type="button" role="radio" aria-checked={!value && other} className={'sport-pick' + (!value && other ? ' on' : '')}
        onClick={() => { setOther(true); onPick(null) }}>
        <span className="sport-tile md"><Icon name="flag" style={{ fontSize: 26 }} /></span><span>Other</span>
      </button>
    </div>
    {/* Upstream's kinds, for a sport not in the list: what recovery and the calendar go by. */}
    {!value && other && children}
  </>
}

function Bars({ byMonth }) {
  const top = Math.max(1, ...byMonth.map(b => b.minutes))
  return <div className="sport-bars" role="img" aria-label={'Minutes per month: ' + byMonth.map(b => `${MONTHS[Number(b.month.slice(5)) - 1]} ${b.minutes}`).join(', ')}>
    {byMonth.map(b => <div key={b.month} className="bar" aria-hidden="true">
      <i className={b.minutes ? '' : 'zero'} style={{ height: (b.minutes ? Math.max(6, b.minutes / top * 54) : 2) + 'px' }} />
      <span>{t(MONTHS[Number(b.month.slice(5)) - 1])}</span>
    </div>)}
  </div>
}

function SportDetail({ id, close }) {
  const S = useStore(s => s.S)
  const sp = sportById(id)
  const acts = useMemo(() => activitiesOf(S), [S.activities]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!sp) return null
  const mine = acts.filter(a => sportOfActivity(a)?.id === sp.id)
  const stats = statsOf(acts, sp, todayISO())
  const { primary, secondary } = musclesOfSport(sp)
  // The map shades what an hour earns, on the balance scale: the sport's own shape.
  const hour = creditOf({ title: sp.name, min: 60 })
  const top = Math.max(...Object.values(hour))
  return <>
    <div className="sport-hero">
      <span className="sport-tile lg"><SportArt sport={sp.id} /></span>
      <div>
        <h3>{sp.name}</h3>
        <div className="kind row" style={{ gap: 5 }}><Icon name={SPORT_ICON[sp.kind] || 'flag'} />{t(SPORT_LABEL[sp.kind] || SPORT_LABEL.other)}</div>
      </div>
    </div>
    <p className="sport-desc">{sp.desc}</p>
    <div className="sport-map"><BodyMap load={sp.muscles} hits={[...primary, ...secondary]} body={S.body} /></div>
    <div className="sport-mus">
      {primary.map(m => <span key={m} className="chip nocap on">{t(MUSCLE_NAME[m])}</span>)}
      {secondary.map(m => <span key={m} className="chip nocap sec">{t(MUSCLE_NAME[m])}</span>)}
    </div>
    <div className="sport-credit">
      Counts lightly: an hour is worth about {Math.round(top * 10) / 10} sets for its main muscles, and never more than three
      in one session. Less than focused training, but your week shows it and recovery counts it.
    </div>
    <div className="small muted" style={{ marginBottom: 2 }}>Your {sp.name.toLowerCase()}</div>
    {stats.sessions ? <>
      <div className="sport-stats">
        <div className="tile"><div className="l">Sessions</div><div className="v v-sm">{stats.sessions}</div></div>
        <div className="tile"><div className="l">Total</div><div className="v v-sm">{hm(stats.minutes)}</div></div>
        <div className="tile"><div className="l">Longest</div><div className="v v-sm">{hm(stats.longest)}</div></div>
      </div>
      <Bars byMonth={stats.byMonth} />
      <div className="list">{mine.slice(0, 5).map(a => <ActivityRow key={a.id} a={a} />)}</div>
      {stats.last && <div className="small dim" style={{ marginTop: 6 }}>Last played {fmtDate(stats.last, true)}</div>}
    </> : <div className="small dim" style={{ margin: '4px 0 12px' }}>Nothing logged yet.</div>}
    <div style={{ height: 14 }} />
    <Button variant="primary" icon="plus" onClick={() => { close(); activitySheet({ sport: sp.id }) }}>Log {sp.name.toLowerCase()}</Button>
  </>
}

/** One sport's page: picture, muscles, what it is, your history, and Log. */
export const sportSheet = id => useUI.getState().openSheet(close => <SportDetail id={id} close={close} />)

function SportsBrowser({ close }) {
  const S = useStore(s => s.S)
  const [q, setQ] = useState('')
  const count = useMemo(() => {
    const n = new Map()
    for (const a of activitiesOf(S)) { const sp = sportOfActivity(a); if (sp) n.set(sp.id, (n.get(sp.id) || 0) + 1) }
    return n
  }, [S.activities]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = SPORTS_LIST.filter(sp => !q.trim() || sp.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((x, y) => (count.get(y.id) || 0) - (count.get(x.id) || 0))
  return <>
    <h3>Sports</h3>
    <div className="small muted" style={{ marginBottom: 10 }}>Sport outside the gym: what each one works, and your history of it.</div>
    <input className="input sport-search" type="search" placeholder="Find a sport" value={q} onChange={e => setQ(e.target.value)} aria-label="Find a sport" />
    <div className="sport-grid">
      {list.map(sp => <button key={sp.id} type="button" className="sport-pick" onClick={() => { close(); sportSheet(sp.id) }}>
        <span className="sport-tile md"><SportArt sport={sp.id} /></span>
        <span>{sp.name}</span>
        {count.get(sp.id) ? <span className="n">{count.get(sp.id)}×</span> : null}
      </button>)}
    </div>
  </>
}

/** Every sport, the ones you play first (Library → Sports). */
export const sportsSheet = () => useUI.getState().openSheet(close => <SportsBrowser close={close} />)

// The sports you play most, most first (the Start sheet's quick rows).
export function topSports(S, n = 3) {
  const count = new Map()
  for (const a of activitiesOf(S)) { const sp = sportOfActivity(a); if (sp) count.set(sp.id, (count.get(sp.id) || 0) + 1) }
  return [...count.entries()].sort((x, y) => y[1] - x[1]).slice(0, n).map(([id]) => sportById(id))
}

/**
 * The Start sheet's way to a sport (StartSheets.jsx): no routine and no workout, an activity in two
 * taps. Your most played sports first, each opening the log sheet already on it, then any sport.
 */
export function StartSports({ close }) {
  const S = useStore(s => s.S)
  const top = topSports(S)
  // Built like ui.jsx Row (.lrow), with the sport's pictogram where Row has its icon.
  const row = (key, art, title, sub, go) => <button key={key} type="button" className="lrow tap sport-lrow" onClick={() => { close(); go() }}>
    {art}
    <span className="lrow-m"><span className="lrow-t">{title}</span><span className="lrow-s">{sub}</span></span>
    <Icon name="chevronRight" className="lrow-c" />
  </button>
  return <>
    <h4 className="sec">Sport</h4>
    {/* Not .menu-list: that list is the routines' (StartSheets.test.jsx reads it). */}
    <div className="list sport-start" style={{ marginBottom: 14 }}>
      {top.map(sp => row(sp.id, <span className="sport-tile sm"><SportArt sport={sp.id} /></span>, 'Log ' + sp.name.toLowerCase(),
        'Time only, no routine needed', () => activitySheet({ sport: sp.id })))}
      {row('any', <span className="lrow-i"><Icon name="figureRun" /></span>, top.length ? 'Another sport' : 'Log a sport',
        'Volleyball, tennis, a run, a hike…', () => activitySheet())}
    </div>
  </>
}

/**
 * In the exercise picker, a search that names a sport ("volley"): sports are not exercises here, so
 * the row says so and logs it as one, rather than "No matches".
 */
export function SportSearchRow({ q, close }) {
  const term = String(q || '').trim().toLowerCase()
  if (term.length < 3) return null
  const hits = SPORTS_LIST.filter(sp => sp.name.toLowerCase().includes(term)).slice(0, 2)
  return hits.map(sp => <div key={sp.id} className="item sport-search-row" role="button" tabIndex={0}
    onClick={() => { close?.(); activitySheet({ sport: sp.id }) }}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close?.(); activitySheet({ sport: sp.id }) } }}>
    <span className="sport-tile sm"><SportArt sport={sp.id} /></span>
    <div className="grow"><div className="tt">{'Log ' + sp.name.toLowerCase() + ' as a sport'}</div>
      <div className="ss">Sports are logged as time, outside the workout</div></div>
    <Icon name="chevronRight" className="chev" />
  </div>)
}
