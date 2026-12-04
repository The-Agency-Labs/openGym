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

/** Whether `S` holds a workout this would convert (App.jsx asks before every update). */
export const hasForkSports = S => Array.isArray(S?.workouts) && S.workouts.some(w => onlyForkSports(w) && !!activityOfForkSport(w))

/**
 * Turns the fork's sport-only workouts of the draft `s` into activities. Mutates `s`; returns how
 * many workouts it converted. One with no minutes in it stays a workout.
 */
export function migrateForkSports(s, now = Date.now()) {
  if (!hasForkSports(s)) return 0
  const map = s.activities && typeof s.activities === 'object' && !Array.isArray(s.activities) ? { ...s.activities } : {}
  const gone = new Set()
  for (const w of s.workouts.filter(onlyForkSports)) {
    const a = activityOfForkSport(w)
    if (!a) continue
    gone.add(w)
    const { id, ...clean } = a
    // Converted on another device, or removed since: that stays as it is.
    if (!Object.hasOwn(map, id)) map[id] = { ...clean, _ts: now }
  }
  if (!gone.size) return 0
  s.workouts = s.workouts.filter(w => !gone.has(w))
  s.activities = map
  if (s.activityStreak === undefined) s.activityStreak = true
  return gone.size
}
