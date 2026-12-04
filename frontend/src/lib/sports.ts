// Fork only (FORK.md, "Sports, like exercises"). Named sports on top of upstream's activities
// (lib/activities.js), so a volleyball night is Volleyball, with its own picture, muscles and
// history, rather than "Ball games".
//
// Nothing new is stored. An activity keeps upstream's shape: `sport` is upstream's kind (ball,
// racket…), so recovery, the calendar and the streak read it as before, and the named sport is its
// `title`, which upstream already keeps and syncs. A title that names a sport here is that sport.
//
// Muscle credit is deliberately cautious (owner, 2026-12-04: "a lot less than focused training,
// but I'd still like to credit it"). An hour of a sport earns its main muscles SETS_PER_HOUR
// effective sets (lib/muscles.js loadOf units) times their weight, about 40% of upstream's own
// recovery estimate for the kind, and never more than CREDIT_CAP sets for any muscle in one
// session, so a three-hour hike is not a leg day.
import type { ISODate } from '../types/model.ts'

export type Weights = Record<string, number>

export interface Sport {
  id: string
  name: string
  /** Upstream's kind (lib/activities.js SPORTS): what recovery and the calendar read. */
  kind: string
  /** Effective sets an hour earns a muscle of weight 1. */
  perHour: number
  muscles: Weights
  desc: string
  /** The pictogram (components/SportArt.jsx). */
  art: string
}

export const CREDIT_CAP = 3
const s = (id: string, name: string, kind: string, perHour: number, muscles: Weights, desc: string, art = id): Sport =>
  ({ id, name, kind, perHour, muscles, desc, art })

export const SPORTS_LIST: Sport[] = [
  s('volleyball', 'Volleyball', 'ball', 2, { quadriceps: 1, calves: 0.9, gluteal: 0.7, 'front-delts': 0.6, 'side-delts': 0.4, abs: 0.3, forearm: 0.3 },
    'Jumping, landing and short sprints, with overhead hitting and passing. Mostly legs and shoulders.'),
  s('beach-volleyball', 'Beach volleyball', 'ball', 2.2, { calves: 1, quadriceps: 1, gluteal: 0.8, 'front-delts': 0.6, 'side-delts': 0.4, abs: 0.3 },
    'Volleyball on sand: every jump and step costs more, so the calves and thighs work harder.', 'volleyball'),
  s('basketball', 'Basketball', 'ball', 2, { quadriceps: 1, calves: 0.9, gluteal: 0.7, hamstring: 0.5, adductors: 0.4, 'front-delts': 0.3 },
    'Sprints, cuts, jumps and constant footwork. Legs first, a little shoulder from shooting.'),
  s('spikeball', 'Spikeball', 'ball', 1.6, { quadriceps: 0.9, calves: 0.8, gluteal: 0.6, obliques: 0.5, 'front-delts': 0.4, forearm: 0.3 },
    'Quick reactions around the net: low lunges, dives and fast hand hits.'),
  s('soccer', 'Soccer', 'football', 2.2, { quadriceps: 1, hamstring: 0.9, calves: 0.8, gluteal: 0.6, adductors: 0.6, 'hip-flexors': 0.5 },
    'Running with sprints, kicking and changes of direction. Thighs, hips and calves.'),
  s('hockey', 'Hockey', 'ball', 2, { quadriceps: 1, gluteal: 0.8, adductors: 0.6, obliques: 0.5, forearm: 0.4, 'lower-back': 0.3 },
    'Low skating or running stance with stick work. Thighs and hips, twisting through the trunk.'),
  s('baseball', 'Baseball', 'ball', 1.2, { obliques: 0.8, 'front-delts': 0.6, forearm: 0.6, quadriceps: 0.5, gluteal: 0.4, 'rear-delts': 0.3 },
    'Short bursts: throwing, swinging and sprinting the bases, with a lot of standing between.'),
  s('ultimate', 'Ultimate frisbee', 'ball', 2, { quadriceps: 1, calves: 0.8, hamstring: 0.7, gluteal: 0.6, 'front-delts': 0.3, forearm: 0.3 },
    'A running game: sprints, cuts and jumps, with throws from the wrist and shoulder.'),
  s('rugby', 'Rugby', 'ball', 2.4, { quadriceps: 1, gluteal: 0.8, hamstring: 0.7, trapezius: 0.6, chest: 0.4, 'upper-back': 0.4 },
    'Running, tackling and pushing in contact. Legs, plus the upper back and shoulders in contact.'),
  s('tennis', 'Tennis', 'racket', 1.8, { quadriceps: 0.8, calves: 0.8, obliques: 0.7, forearm: 0.7, 'front-delts': 0.5, 'rear-delts': 0.3, adductors: 0.4 },
    'Side-to-side footwork and rotating strokes. Legs, the trunk and the racket arm.'),
  s('pickleball', 'Pickleball', 'racket', 1.4, { quadriceps: 0.8, calves: 0.7, forearm: 0.6, obliques: 0.5, 'front-delts': 0.4, adductors: 0.3 },
    'A smaller court than tennis with a lighter paddle: quick steps and short swings.'),
  s('badminton', 'Badminton', 'racket', 1.8, { calves: 0.9, quadriceps: 0.9, forearm: 0.6, 'front-delts': 0.6, obliques: 0.4, adductors: 0.4 },
    'Lunges and jumps to every corner, with fast overhead shots. Legs and the hitting shoulder.'),
  s('squash', 'Squash', 'racket', 2.2, { quadriceps: 1, gluteal: 0.7, calves: 0.7, forearm: 0.6, obliques: 0.5, adductors: 0.4 },
    'Deep lunges and quick turns in a small box. Hard on the thighs and hips.'),
  s('padel', 'Padel', 'racket', 1.6, { quadriceps: 0.8, calves: 0.7, forearm: 0.6, obliques: 0.5, 'front-delts': 0.4 },
    'Doubles on a walled court: short sprints, volleys and overhead smashes.'),
  s('table-tennis', 'Table tennis', 'racket', 0.8, { forearm: 0.7, calves: 0.5, obliques: 0.5, quadriceps: 0.4 },
    'Quick, small movements: wrist and forearm, light footwork.'),
  s('running', 'Running', 'run', 2, { calves: 1, quadriceps: 0.8, hamstring: 0.6, gluteal: 0.6, 'hip-flexors': 0.4 },
    'Steady strides: calves and thighs carry most of it.'),
  s('cycling', 'Cycling', 'ride', 1.6, { quadriceps: 1, gluteal: 0.6, calves: 0.4, hamstring: 0.4 },
    'Pedalling: mostly the front of the thighs, with the glutes on climbs.'),
  s('mountain-biking', 'Mountain biking', 'ride', 2, { quadriceps: 1, gluteal: 0.7, forearm: 0.5, calves: 0.4, abs: 0.3, 'upper-back': 0.3 },
    'Cycling off road: climbs for the legs, and the grip and trunk hold the bike steady.', 'cycling'),
  s('swimming', 'Swimming', 'swim', 1.8, { lats: 1, 'front-delts': 0.6, triceps: 0.5, 'upper-back': 0.5, chest: 0.4, abs: 0.3 },
    'The arms pull and the legs kick: lats and shoulders do most of the work.'),
  s('hiking', 'Hiking', 'hike', 1, { quadriceps: 0.9, gluteal: 0.8, calves: 0.7, hamstring: 0.4 },
    'Walking with hills and a pack: easy on the muscles per hour, but it adds up.'),
  s('climbing', 'Climbing', 'climb', 2.4, { forearm: 1, lats: 0.8, biceps: 0.7, 'upper-back': 0.5, 'rear-delts': 0.4, abs: 0.3 },
    'Pulling and holding: grip, lats and biceps, with the legs pushing up.'),
  s('bouldering', 'Bouldering', 'climb', 2.6, { forearm: 1, lats: 0.8, biceps: 0.7, abs: 0.5, 'upper-back': 0.5, 'front-delts': 0.3 },
    'Short, hard climbs close to the ground: powerful pulls and lots of grip.', 'climbing'),
  s('rowing', 'Rowing', 'row', 2, { lats: 0.8, 'upper-back': 0.8, quadriceps: 0.7, gluteal: 0.5, biceps: 0.4, hamstring: 0.4 },
    'Push with the legs, pull with the back. One of the most whole-body sports there is.'),
  s('kayaking', 'Kayaking', 'row', 1.6, { lats: 0.8, obliques: 0.8, 'front-delts': 0.6, 'upper-back': 0.5, forearm: 0.4 },
    'Paddling from the trunk: the twist drives the stroke, the arms and back follow.'),
  s('skiing', 'Skiing', 'ski', 2, { quadriceps: 1, gluteal: 0.6, adductors: 0.5, abs: 0.3, calves: 0.3 },
    'A bent-knee stance down the hill: long, steady work for the front of the thighs.'),
  s('snowboarding', 'Snowboarding', 'ski', 1.8, { quadriceps: 0.9, gluteal: 0.7, calves: 0.5, obliques: 0.5, abs: 0.3 },
    'Balancing sideways on one board: thighs, hips and the trunk keep you upright.', 'skiing'),
  s('skating', 'Skating', 'ski', 1.6, { quadriceps: 0.9, gluteal: 0.8, adductors: 0.6, calves: 0.4 },
    'Pushing out to the side: the glutes and inner thighs drive each stride.'),
  s('boxing', 'Boxing', 'fight', 2, { 'front-delts': 0.8, triceps: 0.6, obliques: 0.6, calves: 0.5, 'side-delts': 0.4, chest: 0.4, abs: 0.4 },
    'Punching from the legs through the trunk to the shoulders, on your toes all round.'),
  s('martial-arts', 'Martial arts', 'fight', 2, { quadriceps: 0.6, obliques: 0.6, 'front-delts': 0.5, gluteal: 0.5, abs: 0.5, 'hip-flexors': 0.4 },
    'Strikes, kicks and stances: the hips and trunk tie it together.'),
  s('golf', 'Golf', 'other', 0.6, { obliques: 0.8, forearm: 0.5, 'lower-back': 0.4, gluteal: 0.3, quadriceps: 0.3 },
    'A rotating swing, many times over, plus a long walk if you skip the cart.'),
  s('dance', 'Dance', 'dance', 1.2, { calves: 0.8, quadriceps: 0.6, gluteal: 0.5, abs: 0.3 },
    'Steps, turns and jumps: calves and thighs, with the trunk for balance.'),
  s('yoga', 'Yoga', 'yoga', 0.6, { abs: 0.5, 'hip-flexors': 0.4, hamstring: 0.4, 'front-delts': 0.3, gluteal: 0.3 },
    'Held positions and slow flows. Gentle strength, mostly mobility.'),
]

const BY_ID = new Map(SPORTS_LIST.map(x => [x.id, x]))
const BY_NAME = new Map(SPORTS_LIST.map(x => [x.name.toLowerCase(), x]))
// Other words people type for the same sport.
const ALIASES: Record<string, string> = {
  football: 'soccer', run: 'running', jog: 'running', jogging: 'running', bike: 'cycling', ride: 'cycling',
  swim: 'swimming', hike: 'hiking', 'ice hockey': 'hockey', 'field hockey': 'hockey', 'ping pong': 'table-tennis',
  frisbee: 'ultimate', 'rock climbing': 'climbing', kickboxing: 'boxing', karate: 'martial-arts', judo: 'martial-arts',
  bjj: 'martial-arts', taekwondo: 'martial-arts', 'ice skating': 'skating', snowboard: 'snowboarding', ski: 'skiing',
  pilates: 'yoga', mtb: 'mountain-biking', canoe: 'kayaking',
}

export const sportById = (id: string | null | undefined): Sport | null => (id ? BY_ID.get(id) || null : null)

/** The named sport an activity's title says, exactly or by a common other word for it. */
export function sportOfTitle(title: unknown): Sport | null {
  const t = String(title || '').trim().toLowerCase()
  if (!t) return null
  return BY_NAME.get(t) || sportById(ALIASES[t]) || null
}

export interface ActivityLike { sport?: string; min?: number; title?: string; d?: ISODate; at?: number; id?: string; km?: number; note?: string }

// An activity with no named sport still earns something, as cautiously: its kind's typical
// muscles (the named sport most like it), at a lower rate.
const KIND_STANDIN: Record<string, string> = {
  run: 'running', ride: 'cycling', swim: 'swimming', hike: 'hiking', row: 'rowing', ski: 'skiing',
  football: 'soccer', racket: 'tennis', ball: 'basketball', climb: 'climbing', fight: 'boxing', yoga: 'yoga', dance: 'dance',
}

/** The named sport an activity is, or null. */
export const sportOfActivity = (a: ActivityLike | null | undefined): Sport | null => sportOfTitle(a?.title)

/** The profile an activity is credited by: its named sport, else a stand-in for its kind at 3/4 the rate. */
export function profileOf(a: ActivityLike): { perHour: number; muscles: Weights } {
  const named = sportOfActivity(a)
  if (named) return named
  const standin = sportById(KIND_STANDIN[a.sport || ''])
  if (standin) return { perHour: standin.perHour * 0.75, muscles: standin.muscles }
  return { perHour: 0.6, muscles: { quadriceps: 0.5, calves: 0.5 } }
}

/** Effective sets per muscle one session earns: cautious, and capped (see the top of this file). */
export function creditOf(a: ActivityLike): Weights {
  const { perHour, muscles } = profileOf(a)
  const hours = Math.max(0, Number(a.min) || 0) / 60
  const out: Weights = {}
  for (const [m, w] of Object.entries(muscles)) {
    const v = Math.min(CREDIT_CAP, perHour * hours * w)
    if (v > 0) out[m] = Math.round(v * 100) / 100
  }
  return out
}

/** The muscles a sport works, heaviest first: primary (weight 0.7 and up) and the rest. */
export function musclesOfSport(sp: Sport): { primary: string[]; secondary: string[] } {
  const sorted = Object.entries(sp.muscles).sort((x, y) => y[1] - x[1]).map(([m]) => m)
  return { primary: sorted.filter(m => (sp.muscles[m] || 0) >= 0.7), secondary: sorted.filter(m => (sp.muscles[m] || 0) < 0.7) }
}

export interface SportStats { sessions: number; minutes: number; longest: number; last: ISODate | null; byMonth: { month: string; minutes: number }[] }

/** Your history of one sport: totals and the minutes of each of the last `months` months (oldest first). */
export function statsOf(activities: ActivityLike[], sp: Sport, today: ISODate, months = 6): SportStats {
  const mine = activities.filter(a => sportOfActivity(a)?.id === sp.id)
  const out: SportStats = { sessions: mine.length, minutes: 0, longest: 0, last: null, byMonth: [] }
  const [y, m] = today.split('-').map(Number) as [number, number]
  const keys: string[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1)
    keys.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'))
  }
  const per = new Map(keys.map(k => [k, 0]))
  for (const a of mine) {
    const min = Number(a.min) || 0
    out.minutes += min
    out.longest = Math.max(out.longest, min)
    if (a.d && (!out.last || a.d > out.last)) out.last = a.d
    const k = String(a.d || '').slice(0, 7)
    if (per.has(k)) per.set(k, (per.get(k) || 0) + min)
  }
  out.byMonth = keys.map(k => ({ month: k, minutes: per.get(k) || 0 }))
  return out
}
