# FORK.md

What this fork changes from upstream (DuarteSantos8/openGym), and why. One entry per change.

## Build and test workflows (2026-11-11)

What: `.github/workflows/build.yml` builds this fork's three images (`ghcr.io/the-agency-labs/opengym-api`,
`opengym-web` and, since 2026-12-28, `opengym-mcp`; `:latest` and `:<sha>`) on every push to main and by hand (Run workflow); pull requests build without pushing.
Upstream's `test.yml` runs as it is. Upstream's other workflows (Pages, mirror, CLA, release
files, audit, its own Docker publish) are removed: they need upstream's secrets or are for
upstream's releases. `ios.yml` stays in the tree because an upstream test reads it
(`rest-alert.native.test.js`), but it is switched off in the repository's Actions settings
(`gh workflow disable ios.yml`), so it never runs here.
Files: `.github/workflows/build.yml`.

## Week card on Home (2026-11-11, redrawn 2026-12-23)

What: under the plan, the week the strip shows (its arrows move both), as three lanes over the same
seven days: Strength (a body map and the day's sets), Cardio and Mobility (a bar and its minutes).
Each lane has its own week total: sets; minutes and distance per kind;
minutes. Tapping a day opens its workout, or the day sheet when it holds more than one thing or
nothing; holding the card selects none of its words (2026-12-28). The header gives the week's
sessions and time. A profile that never logged anything has no card. Sits outside Home's arranged
cards, so upstream's layout list (`lib/page-layout.js`) and its tests stay untouched.
The lanes use upstream's own kinds (`laneOf`, `laneOfSport` in `lib/week-calendar.ts`):
- An exercise is what `exerciseType` (`lib/health-connect.js`) says from the catalogue: yoga,
  stretching and mobility are Mobility; cardio and plyometrics are Cardio; the rest is Strength. An
  exercise of your own has no category, so it is Mobility when its name, its workout's name, or its
  routine's name or folder says stretch, mobility or yoga. In a workout of several routines, only
  the routine the exercise came from counts.
- Every sport is Cardio, climbing included (owner); yoga is Mobility. Sports shade no muscles here.
- A recovery session of upstream's kind Mobility is Mobility. A sauna or an easy walk is in no lane.
A workout with several kinds is split by its exercises, so nothing counts twice. Its clock is a
lane's time only when the whole workout is that lane; otherwise only time measured in the sets
counts, and untimed ones are shown as sets.
Why: see what the week was made of at a glance; one merged map and one total hid it (owner).
Files: `frontend/src/lib/week-calendar.ts` (pure, tested), `frontend/src/components/WeekCard.jsx`,
`WeekCard.css` (and tests), `frontend/src/views/Home.jsx` (one import, one line).

## Sports moved to upstream's activities (2026-12-03)

What: this fork used to have its own Sports exercise type, thirteen preloaded sports and a Today card
listing every workout. Upstream now has both: activities (`lib/activities.js`: time-only sport, by hand
on the day sheet or from Health, in the calendar, recovery and optionally the streak) and its own row
for every workout done today (#1538). The fork's versions are gone. Workouts logged with an old
preloaded sport (`sport-<name>`, the entry alone) became activities on first open, named after the
sport, with the removal stamped so it syncs; the streak keeps counting those days (activities on for
the streak unless the profile already chose). It also (2026-12-04) removed routines made of
nothing but those old sports, with the plan days pinned to them.
Removed 2026-12-12: every device had opened a build with it (owner), so the one-time migration
(`frontend/src/lib/fork-sports-migration.js`, its test and its effect in `App.jsx`) is gone.
Files: none left.

## Sports, like exercises (2026-12-04)

What: 32 named sports (volleyball, pickleball, spikeball, climbing…) on top of upstream's activities,
each with its own pictogram, the muscles it works, a short description and your history of it.
Library → Sports lists them (yours first); a sport's page has its picture, a body map with primary and
secondary muscles, how lightly it counts, your sessions, total and longest, minutes per month and
recent sessions, and Log. The log sheet picks a sport from tiles (yours first, More for the rest,
Other for upstream's kinds); activity rows show the pictogram. Logging needs no routine: the Start
sheet has a Sport section (your most played sports, one tap each, then any sport), and searching the
exercise picker for a sport ("volley") offers to log it as one.
Nothing new is stored: the named sport is the activity's `title` (upstream keeps and syncs it) and
`sport` stays upstream's kind, so recovery, the calendar and the streak read it as before.
Muscle credit is cautious on purpose (owner: "a lot less than focused training, but I'd still like to
credit it"): an hour earns a sport's main muscles 0.6 to 2.6 effective sets, at most 60% of upstream's
recovery estimate for the kind, and never more than 3 per muscle in one session. The week card
counts sports as minutes in its Cardio lane. Upstream's recovery model is unchanged.
Art: our own SVG pictograms (one pose-driven figure plus the sport's gear), nothing from the
licensed exercise media.
Files: `frontend/src/lib/sports.ts` (catalogue, credit, stats), `frontend/src/components/SportArt.jsx`,
`SportSheet.jsx`, `Sports.css` (and tests); hooks in `components/ActivitySheet.jsx` (picker, title,
About link, preset, row picture), `views/Library.jsx` (one button), `components/StartSheets.jsx`
(the Sport section), `sheets.jsx` (the picker's search row).
Note: the new words are plain English, not in the locale packs.

## "No timer" over MCP (2026-12-27)

What: `create_routine` and `update_routine` take `rest_off` on each exercise. true is the app's own
"No timer" (`restOff`, and its `restSec` goes); false takes it away again, back to the global timer;
omitted keeps what the exercise had; true with a `rest_sec` above 0 is refused. `get_routine` shows it.
Why: the coach plans stretches, which need no rest, and could only set seconds or the global timer.
Taking it away stores `restOff: false` rather than dropping the key: the api puts back a key that a
planner's write leaves out (`keepKeys` in `api/sync-stamps.js`).
Files: `frontend/src/lib/routine-write.ts` (the rule), `mcp/src/routine-tools.js`, `mcp/src/tools.js`,
`mcp/src/i18n.js`, `mcp/README.md`; tests in `mcp/test/rest-off.test.js`.
Note: it reaches an assistant only where the running mcp image is built from this fork.
