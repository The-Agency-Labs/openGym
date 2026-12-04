// Fork only (FORK.md, "Sports moved to upstream's activities"). Until 2026-12 this fork logged a
// sport as a workout holding one built-in exercise, id 'sport-<name>' (sport-volleyball, …),
// minutes only. Upstream now has activities (lib/activities.js) for exactly that, so the fork's
// sports are gone and those workouts would read as an unknown exercise.
//
// App.jsx runs this through the store's update() whenever a copy holds such a workout: a workout
// made of nothing but those entries becomes an activity (its sport read from the name with
// upstream's sportOfName, 'other' when none fits) and leaves S.workouts. Going through update()
// stamps the removal (sync-merge stampDeletions), so a device that still has the workout does not
// bring it back. The activity id is a hash of the workout's day, start and name, so two devices
// that each convert the same workout write the same entry. A workout that mixes a sport with lifts
// is left as it is (there were none). The streak counted those days before, so a copy that
// converts something and never chose turns activities on for the streak.
//
// Two leftovers of the same model go too (2026-12-04): a routine made of nothing but those
// exercises (sports need no routine: they are logged as activities) is removed with the plan days
// pinned to it, unless the rotation or the coach queue still names it; and a workout started from
// such a routine that lost its sport entry (no entries left, only its clock) becomes the activity
// it was, from the routine's sport and the workout's own length.
//
// Safe to delete, with its App.jsx effect, once every device has opened a build with it.
import { sportOfName, readActivity } from './activities.js'
import { hashId } from './weigh-ins.js'

const PREFIX = 'sport-'
const isForkSport = e => typeof e?.id === 'string' && e.id.startsWith(PREFIX)
const nameOf = e => String(e?.id || '').slice(PREFIX.length).split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
const onlyForkSports = w => Array.isArray(w?.entries) && w.entries.length > 0 && w.entries.every(isForkSport)
const num = v => (Number(v) > 0 ? Number(v) : 0)


/** The activity a fork sport workout becomes, with its id, or null when it holds no minutes. */
export function activityOfForkSport(w) {
  const name = nameOf(w.entries[0])
  const setMin = w.entries.reduce((n, e) => n + (Array.isArray(e.sets) ? e.sets : []).reduce((m, s) => m + (s && s.done !== false ? num(s.min) : 0), 0), 0)
  const span = num(w.end) > num(w.start) ? (w.end - w.start) / 60e3 : 0
  const a = readActivity({ d: w.d, sport: sportOfName(name) || 'other', min: Math.round(setMin || span), at: num(w.start), title: name, note: w.note, src: 'manual' })
  return a && { id: 'f' + hashId(`${w.d}|${num(w.start)}|${name}`), ...a }
}

const onlySportRoutine = r => Array.isArray(r?.ex) && r.ex.length > 0 && r.ex.every(isForkSport)
const sportRoutines = S => (Array.isArray(S?.routines) ? S.routines : []).filter(onlySportRoutine)
// The routine ids the schedule still uses: a routine in them stays (its user decides).
function scheduled(S) {
  const ids = new Set()
  for (const id of Array.isArray(S?.rotation?.sequence) ? S.rotation.sequence : []) ids.add(id)
  for (const id of Array.isArray(S?.queue?.ids) ? S.queue.ids : []) ids.add(id)
  for (const v of Object.values(S?.week && typeof S.week === 'object' ? S.week : {})) for (const id of [].concat(v || [])) ids.add(id)
  return ids
}
const removableRoutines = S => { const keep = scheduled(S); return sportRoutines(S).filter(r => !keep.has(r.id)) }
const routineIdsOf = w => (Array.isArray(w?.routineIds) && w.routineIds.length ? w.routineIds : w?.routineId ? [w.routineId] : [])
// An empty workout started from a sport-only routine: the activity it was.
function emptySportWorkout(w, routines) {
  if (!w || (Array.isArray(w.entries) && w.entries.length)) return null
  const r = routines.find(x => routineIdsOf(w).includes(x.id))
  if (!r) return null
  const target = r.ex[0]
  const span = num(w.end) > num(w.start) ? (w.end - w.start) / 60e3 : 0
  return activityOfForkSport({ ...w, entries: [{ id: target.id, sets: [{ min: Math.round(span || num(target.min)), done: true }] }] })
}

/** Whether `S` holds anything this would convert or remove (App.jsx asks before every update). */
export const hasForkSports = S => {
  const workouts = Array.isArray(S?.workouts) ? S.workouts : []
  const routines = sportRoutines(S)
  return workouts.some(w => (onlyForkSports(w) && !!activityOfForkSport(w)) || !!emptySportWorkout(w, routines)) || removableRoutines(S).length > 0
}

/**
 * Turns the fork's sport-only workouts of the draft `s` into activities. Mutates `s`; returns how
 * many workouts it converted. One with no minutes in it stays a workout.
 */
export function migrateForkSports(s, now = Date.now()) {
  if (!hasForkSports(s)) return 0
  const map = s.activities && typeof s.activities === 'object' && !Array.isArray(s.activities) ? { ...s.activities } : {}
  const gone = new Set()
  const routines = sportRoutines(s)
  for (const w of Array.isArray(s.workouts) ? s.workouts : []) {
    const a = onlyForkSports(w) ? activityOfForkSport(w) : emptySportWorkout(w, routines)
    if (!a) continue
    gone.add(w)
    const { id, ...clean } = a
    // Converted on another device, or removed since: that stays as it is.
    if (!Object.hasOwn(map, id)) map[id] = { ...clean, _ts: now }
  }
  // The sport-only routines nothing schedules, and the plan days pinned to them.
  const drop = new Set(removableRoutines(s).map(r => r.id))
  if (drop.size) {
    s.routines = s.routines.filter(r => !drop.has(r.id))
    if (s.dayPlan && typeof s.dayPlan === 'object') {
      const plan = { ...s.dayPlan }
      for (const [d, v] of Object.entries(plan)) {
        const ids = [].concat(v || [])
        if (ids.some(id => drop.has(id))) {
          const left = ids.filter(id => !drop.has(id))
          if (left.length) plan[d] = Array.isArray(v) ? left : left[0]
          else delete plan[d]
        }
      }
      s.dayPlan = plan
    }
  }
  if (gone.size) {
    s.workouts = s.workouts.filter(w => !gone.has(w))
    s.activities = map
    if (s.activityStreak === undefined) s.activityStreak = true
  }
  return gone.size + drop.size
}
