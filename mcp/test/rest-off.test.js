// "No timer" on an exercise (restOff) over MCP: the write tools take rest_off, get_routine shows it,
// and it survives, and leaves, a round trip through the real api, which puts back keys a write left out.
import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { z } from 'zod'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { buildDemoState } from '../../frontend/src/lib/demoSeed.js'
import { createRoutine, updateRoutine } from '../../frontend/src/lib/routine-write.ts'
import { _seedStateForTests } from '../src/state.js'
import { TOOLS } from '../src/tools.js'
import { createRoutineTool, updateRoutineTool } from '../src/routine-tools.js'

const PUSHUP = '0662'
const slot = more => ({ id: PUSHUP, mode: 'reps', sets: 3, reps: 10, bodyweight: true, ...more })
let S
const change = (id, ex) => updateRoutine(S, id, { exercises: [{ exercise: PUSHUP, ...ex }] })

beforeEach(() => {
  S = buildDemoState()
  S.routines.push({ id: 'off', name: 'Off', ex: [slot({ restOff: true })] })
  S.routines.push({ id: 'own', name: 'Own', ex: [slot({ restSec: 90 })] })
  S.routines.push({ id: 'plain', name: 'Plain', ex: [slot()] })
})

describe('writing rest_off', () => {
  test('true sets No timer and drops the rest of its own', () => {
    const ex = change('own', { rest_off: true }).routine.ex[0]
    expect(ex.restOff).toBe(true)
    expect(ex).not.toHaveProperty('restSec')
    expect(createRoutine(S, { name: 'Stretch', exercises: [{ exercise: PUSHUP, rest_off: true }] }).routine.ex[0].restOff).toBe(true)
  })
  test('false goes back to the global timer, and writes nothing on a slot that never had it', () => {
    const ex = change('off', { rest_off: false }).routine.ex[0]
    expect(ex.restOff).toBe(false)
    expect(ex).not.toHaveProperty('restSec')
    expect(change('plain', { rest_off: false }).routine.ex[0]).not.toHaveProperty('restOff')
  })
  test('omitted keeps what the slot has', () => {
    expect(change('off', { sets: 5 }).routine.ex[0]).toMatchObject({ sets: 5, restOff: true })
    expect(change('own', { sets: 5 }).routine.ex[0]).toMatchObject({ sets: 5, restSec: 90 })
  })
  test('true with a rest_sec above 0 is refused; with 0 it is not', () => {
    expect(change('own', { rest_off: true, rest_sec: 60 }).problems.map(p => p.field)).toEqual(['exercises[0].rest_off'])
    expect(change('own', { rest_off: true, rest_sec: 0 }).routine.ex[0].restOff).toBe(true)
  })
  test('a rest_sec on a No timer slot takes No timer away', () => {
    expect(change('off', { rest_sec: 45 }).routine.ex[0]).toMatchObject({ restSec: 45, restOff: false })
  })
  test('both tools take the field, and only a boolean', () => {
    const exercises = [{ exercise: PUSHUP, rest_off: true }]
    expect(z.object(createRoutineTool.schema).parse({ name: 'X', exercises })).toMatchObject({ exercises })
    expect(z.object(updateRoutineTool.schema).parse({ routine_id: 'off', exercises })).toMatchObject({ exercises })
    expect(z.object(createRoutineTool.schema).safeParse({ name: 'X', exercises: [{ exercise: PUSHUP, rest_off: 'yes' }] }).success).toBe(false)
  })
})

test('get_routine shows rest_off only where No timer applies', () => {
  S.routines.push({ id: 'mix', name: 'Mix', ex: [slot({ restOff: true }), slot({ restOff: false }), slot({ restOff: true, restSec: 30 })] })
  _seedStateForTests(S)
  const r = TOOLS.find(t => t.name === 'get_routine').handler({ routine_id: 'mix' })
  expect(r.exercises.map(e => [e.rest_off, e.rest_sec])).toEqual([[true, undefined], [undefined, undefined], [undefined, 30]])
})

const API = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'api')
const HAVE_API = fs.existsSync(path.join(API, 'node_modules', '@simplewebauthn', 'server'))
if (!HAVE_API && process.env.CI) throw new Error('api/node_modules is missing: run `npm ci` in api/ before the MCP tests in CI')

describe.skipIf(!HAVE_API)('against the real api', () => {
  const UID = 'test-uid'   // the profile _seedStateForTests makes this server read
  const SECRET = crypto.randomBytes(32).toString('hex')
  const payload = `${UID}:${Date.now() + 86400000}:0`
  const TOKEN = payload + '.' + crypto.createHmac('sha256', SECRET).update(payload).digest('base64url')
  let child, dataDir, base, log = ''
  beforeAll(async () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-mcp-rest-'))
    fs.writeFileSync(path.join(dataDir, 'secret'), SECRET, { mode: 0o600 })
    fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ users: [{ id: UID, name: 'Test', created: new Date().toISOString() }], creds: [], subs: [], invites: [] }))
    fs.writeFileSync(path.join(dataDir, `state-${UID}.json`), JSON.stringify({ unit: 'kg', restSec: 120, routines: [{ id: 'r1', name: 'Mobility', ex: [slot({ restSec: 90 })], _ts: 1000 }], week: {}, workouts: [], customEx: [], deleted: {}, edited: {}, _rev: 5, _wid: 'w-seed', _ts: 1000 }))
    child = spawn(process.execPath, ['server.js'], { cwd: API, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PORT: '0', DATA_DIR: dataDir, ORIGIN: 'http://localhost:8080', RP_ID: 'localhost' } })
    child.stderr.on('data', d => { log += d })
    const port = await new Promise((resolve, reject) => {
      const give = setTimeout(() => reject(new Error('server never announced a port:\n' + log)), 20000)
      child.stdout.on('data', d => {
        log += d
        const m = /gym-api on :(\d+)/.exec(log)
        if (m) { clearTimeout(give); resolve(+m[1]) }
      })
      child.once('exit', code => { clearTimeout(give); reject(new Error(`server exited (${code}):\n${log}`)) })
    })
    base = `http://127.0.0.1:${port}`
  }, 30000)
  afterAll(() => {
    child?.kill('SIGKILL')
    if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true })
  })
  const write = async ex => {
    const r = await updateRoutineTool.handler({ routine_id: 'r1', exercises: [{ exercise: PUSHUP, ...ex }] }, { env: { OPENGYM_URL: base, OPENGYM_TOKEN: TOKEN } })
    expect(r).toMatchObject({ saved: true })
    return JSON.parse(fs.readFileSync(path.join(dataDir, `state-${UID}.json`), 'utf8')).routines[0].ex[0]
  }

  test('No timer is stored, kept by a later edit, and really taken away', async () => {
    const on = await write({ rest_off: true })
    expect(on.restOff).toBe(true)
    expect(on).not.toHaveProperty('restSec')
    expect((await write({ sets: 2 })).restOff).toBe(true)
    expect((await write({ rest_off: false })).restOff).not.toBe(true)
    await write({ rest_off: true })
    const own = await write({ rest_sec: 45 })
    expect(own.restSec).toBe(45)
    expect(own.restOff).not.toBe(true)
  })
})
