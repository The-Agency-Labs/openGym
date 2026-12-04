// Fork only (FORK.md, "Sports, like exercises"). A pictogram per sport, drawn here: one figure
// built from a pose (joint positions on a 64 × 64 grid) in the text colour, and the sport's gear in
// the accent. Our own drawings, nothing from the licensed exercise media.
import { sportById } from '../lib/sports.ts'

// Joints: h head, n neck, p hip; le/lh left elbow and hand, re/rh right; lk/lf left knee and foot, rk/rf right.
const P = (h, n, p, le, lh, re, rh, lk, lf, rk, rf) => ({ h, n, p, le, lh, re, rh, lk, lf, rk, rf })

const ball = (x, y, r = 4) => <circle className="sa-prop" cx={x} cy={y} r={r} />
const line = (x1, y1, x2, y2, w = 2.5) => <line className="sa-gear" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={w} />
const racket = (x, y, deg, rx = 5, ry = 6.5, len = 9) => <g transform={`rotate(${deg} ${x} ${y})`}>
  <line className="sa-gear" x1={x} y1={y} x2={x} y2={y - len} strokeWidth={2.5} />
  <ellipse className="sa-gear sa-hollow" cx={x} cy={y - len - ry} rx={rx} ry={ry} strokeWidth={2.2} />
</g>
const paddle = (x, y, deg) => <g transform={`rotate(${deg} ${x} ${y})`}>
  <line className="sa-gear" x1={x} y1={y} x2={x} y2={y - 6} strokeWidth={2.5} />
  <rect className="sa-prop" x={x - 4.5} y={y - 16} width={9} height={11} rx={4} />
</g>
const ground = (x1 = 6, x2 = 58, y = 61) => line(x1, y, x2, y, 1.6)
const waves = y => <path className="sa-gear sa-hollow" strokeWidth={2} d={`M4 ${y} q5 -3 10 0 t10 0 t10 0 t10 0 t10 0 t10 0`} />

const ART = {
  volleyball: { pose: P([28, 13], [29, 20], [31, 37], [23, 24], [19, 30], [34, 13], [39, 6], [27, 46], [30, 55], [35, 45], [38, 54]),
    gear: <>{ball(45, 6)}{line(52, 22, 52, 61, 1.6)}{line(48, 22, 56, 22, 1.6)}</> },
  basketball: { pose: P([28, 18], [29, 25], [31, 42], [23, 22], [27, 13], [35, 21], [33, 12], [27, 51], [30, 60], [35, 50], [37, 58]),
    gear: <>{ball(31, 7)}{line(46, 12, 58, 12, 2)}<path className="sa-gear sa-hollow" strokeWidth={1.5} d="M47 12 l2 7 h6 l2 -7" /></> },
  spikeball: { pose: P([24, 21], [27, 27], [32, 39], [22, 33], [20, 40], [36, 32], [43, 41], [28, 49], [23, 59], [38, 49], [38, 59]),
    gear: <><ellipse className="sa-gear sa-hollow" cx={51} cy={56} rx={9} ry={2.6} strokeWidth={2} />{ball(51, 47, 3)}</> },
  soccer: { pose: P([27, 10], [28, 17], [30, 35], [21, 22], [15, 26], [35, 22], [41, 19], [28, 47], [27, 59], [38, 41], [46, 46]),
    gear: <>{ball(51, 51)}{ground()}</> },
  hockey: { pose: P([22, 16], [26, 22], [36, 33], [30, 29], [35, 37], [33, 25], [39, 36], [31, 45], [25, 57], [41, 45], [46, 57]),
    gear: <>{line(36, 34, 52, 56)}{line(52, 56, 59, 56)}{ball(46, 58, 2)}</> },
  baseball: { pose: P([30, 12], [31, 19], [32, 37], [37, 21], [41, 16], [38, 22], [42, 15], [28, 48], [24, 59], [37, 48], [40, 59]),
    gear: <>{line(42, 15, 30, 3, 3.5)}{ball(14, 14, 3)}</> },
  ultimate: { pose: P([30, 11], [31, 18], [32, 36], [24, 22], [20, 28], [38, 19], [44, 17], [29, 47], [24, 58], [37, 46], [42, 56]),
    gear: <><ellipse className="sa-prop" cx={51} cy={15} rx={6} ry={2} /></> },
  rugby: { pose: P([26, 12], [28, 19], [33, 36], [33, 22], [37, 27], [24, 25], [19, 30], [29, 47], [23, 58], [39, 46], [44, 56]),
    gear: <><ellipse className="sa-prop" cx={39} cy={25} rx={5.5} ry={3.5} transform="rotate(-30 39 25)" /></> },
  tennis: { pose: P([28, 11], [29, 18], [31, 36], [23, 23], [19, 29], [36, 20], [42, 16], [27, 47], [24, 58], [37, 46], [41, 57]),
    gear: <>{racket(42, 16, 40)}{ball(15, 20, 2.6)}</> },
  pickleball: { pose: P([28, 13], [29, 20], [31, 37], [23, 26], [20, 32], [36, 26], [42, 28], [27, 48], [23, 58], [36, 48], [40, 58]),
    gear: <>{paddle(42, 28, 70)}{ball(56, 22, 2.6)}</> },
  badminton: { pose: P([29, 14], [30, 21], [31, 38], [24, 24], [20, 19], [35, 14], [37, 6], [28, 48], [26, 58], [35, 48], [38, 58]),
    gear: <>{racket(37, 6, 25, 4, 5, 6)}<path className="sa-prop" d="M16 8 l4 6 l-6 1 z" /></> },
  squash: { pose: P([24, 16], [27, 22], [34, 36], [26, 30], [22, 35], [34, 27], [42, 30], [30, 47], [21, 57], [42, 46], [47, 57]),
    gear: <>{racket(42, 30, 80, 4, 5.5, 7)}{line(60, 6, 60, 61, 1.6)}</> },
  padel: { pose: P([28, 12], [29, 19], [31, 37], [23, 23], [19, 29], [36, 16], [41, 9], [27, 48], [24, 58], [36, 48], [40, 58]),
    gear: <>{paddle(41, 9, 20)}{ball(52, 5, 2.6)}</> },
  'table-tennis': { pose: P([26, 16], [28, 23], [31, 39], [23, 29], [20, 34], [34, 29], [39, 33], [28, 49], [25, 59], [35, 49], [38, 59]),
    gear: <>{line(38, 40, 62, 40, 2.5)}{line(50, 40, 50, 46, 2)}{ball(52, 30, 2.4)}<circle className="sa-prop" cx={41} cy={31} r={3.5} /></> },
  running: { pose: P([33, 9], [32, 16], [30, 33], [38, 22], [42, 18], [25, 21], [21, 27], [38, 42], [36, 54], [24, 43], [16, 46]),
    gear: <>{ground()}</> },
  cycling: { pose: P([30, 14], [33, 20], [22, 31], [40, 25], [44, 30], [38, 25], [44, 30], [31, 38], [27, 50], [30, 41], [36, 46]),
    gear: <><circle className="sa-gear sa-hollow" cx={14} cy={50} r={9} strokeWidth={2.4} /><circle className="sa-gear sa-hollow" cx={50} cy={50} r={9} strokeWidth={2.4} />
      <path className="sa-gear sa-hollow" strokeWidth={2.2} d="M14 50 L22 33 L44 31 L50 50 M22 33 L30 50 L44 31" /></> },
  swimming: { pose: P([47, 38], [41, 39], [24, 41], [44, 30], [52, 24], [36, 45], [30, 47], [17, 40], [9, 38], [17, 43], [9, 45]),
    gear: <>{waves(46)}{waves(54)}</> },
  hiking: { pose: P([31, 10], [30, 17], [29, 35], [36, 24], [42, 28], [25, 25], [22, 32], [35, 45], [38, 56], [24, 46], [21, 57]),
    gear: <>{line(42, 28, 46, 60, 2.2)}<rect className="sa-prop" x={20} y={17} width={8} height={13} rx={3} /><path className="sa-gear sa-hollow" strokeWidth={1.6} d="M4 61 L58 54" /></> },
  climbing: { pose: P([30, 18], [30, 25], [31, 41], [24, 18], [22, 10], [37, 20], [40, 13], [26, 49], [24, 56], [37, 49], [41, 46]),
    gear: <>{line(50, 2, 50, 62, 2)}{ball(22, 9, 2.6)}{ball(41, 12, 2.6)}{ball(42, 46, 2.6)}{ball(23, 57, 2.6)}{ball(12, 30, 2)}{ball(36, 58, 2)}</> },
  rowing: { pose: P([22, 24], [25, 30], [32, 44], [34, 34], [42, 36], [33, 33], [42, 35], [41, 38], [50, 44], [41, 39], [50, 45]),
    gear: <><path className="sa-gear sa-hollow" strokeWidth={2.4} d="M8 49 Q32 56 58 47" />{line(42, 36, 18, 58, 2.4)}{waves(58)}</> },
  kayaking: { pose: P([30, 18], [31, 25], [32, 40], [25, 30], [20, 26], [37, 30], [43, 34], [38, 42], [46, 43], [38, 43], [46, 44]),
    gear: <><path className="sa-prop" d="M6 44 Q32 52 60 44 Q32 49 6 44 z" />{line(14, 18, 50, 42, 2.4)}<ellipse className="sa-prop" cx={13} cy={17} rx={2.5} ry={4} transform="rotate(-55 13 17)" /><ellipse className="sa-prop" cx={51} cy={43} rx={2.5} ry={4} transform="rotate(-55 51 43)" />{waves(56)}</> },
  skiing: { pose: P([28, 14], [30, 20], [33, 35], [25, 26], [21, 32], [37, 26], [41, 33], [26, 43], [32, 53], [33, 44], [39, 53]),
    gear: <>{line(16, 52, 52, 58, 2.4)}{line(22, 50, 56, 56, 2.4)}{line(21, 32, 15, 50, 1.8)}{line(41, 33, 47, 52, 1.8)}</> },
  skating: { pose: P([24, 14], [27, 20], [35, 33], [21, 24], [15, 30], [33, 25], [44, 28], [31, 45], [27, 57], [44, 40], [54, 40]),
    gear: <>{line(22, 59, 33, 59, 2.2)}{line(51, 43, 58, 41, 2.2)}{ground()}</> },
  boxing: { pose: P([27, 12], [29, 19], [31, 37], [35, 23], [44, 20], [24, 26], [28, 18], [27, 48], [23, 59], [37, 48], [40, 59]),
    gear: <>{ball(46, 20, 3.6)}{ball(29, 17, 3.6)}</> },
  'martial-arts': { pose: P([20, 15], [23, 22], [29, 37], [17, 27], [13, 22], [29, 27], [33, 22], [28, 48], [27, 59], [40, 31], [53, 23]),
    gear: <>{ground()}</> },
  golf: { pose: P([26, 13], [28, 20], [31, 36], [30, 28], [34, 34], [31, 28], [34, 34], [28, 47], [25, 59], [35, 47], [37, 59]),
    gear: <>{line(34, 34, 46, 57, 2.2)}{line(46, 57, 50, 57, 3)}{ball(54, 58, 2.2)}{line(58, 30, 58, 61, 1.4)}<path className="sa-prop" d="M58 30 l-7 3 l7 3 z" /></> },
  dance: { pose: P([30, 10], [31, 17], [32, 34], [24, 13], [20, 6], [38, 20], [45, 18], [30, 46], [30, 58], [41, 40], [50, 44]),
    gear: <>{ground()}</> },
  yoga: { pose: P([22, 30], [26, 34], [38, 22], [24, 42], [20, 52], [26, 42], [22, 52], [44, 38], [48, 52], [44, 38], [50, 52]),
    gear: <><rect className="sa-prop" x={10} y={55} width={46} height={3} rx={1.5} /></> },
}

function Figure({ pose: q }) {
  const path = pts => 'M' + pts.map(p => p.join(' ')).join(' L')
  return <g className="sa-fig">
    <path d={path([q.n, q.p])} strokeWidth={6.5} />
    <path d={path([q.n, q.le, q.lh])} strokeWidth={4.6} />
    <path d={path([q.n, q.re, q.rh])} strokeWidth={4.6} />
    <path d={path([q.p, q.lk, q.lf])} strokeWidth={5.2} />
    <path d={path([q.p, q.rk, q.rf])} strokeWidth={5.2} />
    <circle cx={q.h[0]} cy={q.h[1]} r={5} className="sa-head" />
  </g>
}

export const hasArt = key => !!ART[key]

/** The pictogram of a sport (by id or its `art` key). Decoration: the name is always beside it. */
export default function SportArt({ sport, className = '' }) {
  const key = sportById(sport)?.art || sport
  const a = ART[key]
  if (!a) return null
  return <svg className={'sport-art ' + className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    {a.gear}
    <Figure pose={a.pose} />
  </svg>
}
