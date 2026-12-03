// Old against new, in one command: the noise (old against itself), the measurements (new and old
// alternated), the frames (old twice, new once, on a virtual clock) and their pixels, and a summary.
//
//   node perf/sweep/check.mjs --old http://127.0.0.1:5194 --new http://127.0.0.1:5193
//   node perf/sweep/check.mjs --old <build> --new <build> --prod          # production builds (perf/lib/serve.mjs)
//   node perf/sweep/check.mjs --old <url> --new <url> --device 9222       # a phone over adb: measurements only
//
// --rounds (5), --scenario (landing | moving), --dir (where everything goes; a temporary folder by default).
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? fallback : args[i + 1]
}
const oldUrl = opt('old', null)
const newUrl = opt('new', null)
if (!oldUrl || !newUrl) throw new Error('usage: check.mjs --old <url> --new <url> [--prod] [--rounds 5] [--scenario landing] [--device <port>] [--dir <folder>]')
const rounds = opt('rounds', '5')
const scenario = opt('scenario', 'landing')
const device = opt('device', null)
const prod = args.includes('--prod')
const dir = opt('dir', null) ?? mkdtempSync(path.join(os.tmpdir(), 'sweep-check-'))
mkdirSync(dir, { recursive: true })

/** A script beside this one, its output shown and kept in `<dir>/<log>`. */
function run(script, list, log) {
  console.log(`\n$ node ${script} ${list.join(' ')}`)
  const r = spawnSync(process.execPath, [path.join(here, script), ...list], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 })
  process.stdout.write(r.stdout ?? '')
  writeFileSync(path.join(dir, log), r.stdout ?? '')
  if (r.status) throw new Error(`${script} failed (${r.status}); its output is in ${path.join(dir, log)}`)
}

const common = ['--rounds', rounds, '--scenario', scenario, ...(prod ? ['--prod'] : []), ...(device ? ['--device', device] : [])]
run('measure.mjs', ['--url', oldUrl, '--vs', oldUrl, ...common, '--out', path.join(dir, 'noise.json')], 'noise.txt')
run('measure.mjs', ['--url', newUrl, '--vs', oldUrl, ...common, '--out', path.join(dir, 'measure.json')], 'measure.txt')
if (!device) {
  // The look: old recorded twice (the noise of a recording), new once.
  const flags = prod ? ['--prod'] : []
  run('frames.mjs', ['--url', oldUrl, '--dir', path.join(dir, 'frames-old'), ...flags], 'frames-old.txt')
  run('frames.mjs', ['--url', oldUrl, '--dir', path.join(dir, 'frames-old-again'), ...flags], 'frames-old-again.txt')
  run('frames.mjs', ['--url', newUrl, '--dir', path.join(dir, 'frames-new'), ...flags], 'frames-new.txt')
  run('pixels.mjs', [path.join(dir, 'frames-old'), path.join(dir, 'frames-new'), path.join(dir, 'frames-old-again')], 'pixels.txt')
}
run('summary.mjs', ['--noise', path.join(dir, 'noise.json'), '--window', 'burst,run,end,all', `${path.join(dir, 'measure.json')}:b`, path.join(dir, 'measure.json')], 'summary.txt')
console.log(`\neverything is in ${dir}`)
