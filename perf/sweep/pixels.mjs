// Two recordings of frames.mjs, frame by frame: how many pixels differ, by how much at most, and
// where; the glass canvases as they were drawn; and the order of what happened in each frame.
//
//   node perf/sweep/pixels.mjs <old> <new>              # old against new
//   node perf/sweep/pixels.mjs <old> <new> <old2>       # and the noise: old against a second recording of old
//
// With the noise: a pixel that is the same in both recordings of old and differs in new is a change
// in the look ("clean"). A pixel that differs between the two recordings of old is noise (something
// that runs on real time, not the clock): it is counted apart and cannot be judged.
// A difference above the noise is a change in the look.
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { decodePng } from '../lib/png.mjs'

const [a, b, noiseDir] = process.argv.slice(2)
if (!a || !b) throw new Error('usage: pixels.mjs <old> <new> [<old again>]')

const load = (dir) => JSON.parse(readFileSync(path.join(dir, 'frames.json'), 'utf8'))
const at = (log, name) => log.frames.findIndex((f) => f.marks.includes(name))

/** Pixels that differ between two RGBA buffers of one size: how many, the largest channel difference, and their box. */
function diff(x, y, width) {
  let count = 0
  let most = 0
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -1
  let y1 = -1
  for (let i = 0; i < x.length; i += 4) {
    const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]), Math.abs(x[i + 3] - y[i + 3]))
    if (!d) continue
    count++
    if (d > most) most = d
    const p = i / 4
    const px = p % width
    const py = (p - px) / width
    if (px < x0) x0 = px
    if (px > x1) x1 = px
    if (py < y0) y0 = py
    if (py > y1) y1 = py
  }
  return { count, most, box: count ? [x0, y0, x1, y1] : null }
}

/** Old, new and old again, pixel by pixel: what differs in new where the two olds agree, and how much lies in the noise. */
function diff3(a, b, n, width) {
  let clean = 0
  let most = 0
  let noisy = 0
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -1
  let y1 = -1
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]))
    if (!d) continue
    if (a[i] !== n[i] || a[i + 1] !== n[i + 1] || a[i + 2] !== n[i + 2] || a[i + 3] !== n[i + 3]) {
      noisy++
      continue
    }
    clean++
    if (d > most) most = d
    const p = i / 4
    const px = p % width
    const py = (p - px) / width
    if (px < x0) x0 = px
    if (px > x1) x1 = px
    if (py < y0) y0 = py
    if (py > y1) y1 = py
  }
  return { count: clean, most, noisy, box: clean ? [x0, y0, x1, y1] : null }
}

function compare(dirA, dirB, dirN = null) {
  const A = load(dirA)
  const B = load(dirB)
  const marks = ['touchstart', 'touchend', 'turn', 'vt-start', 'vt-ready', 'wave-out']
  const align = Object.fromEntries(marks.map((m) => [m, [at(A, m), at(B, m)]]))
  const n = Math.min(A.frames.length, B.frames.length)
  const rows = []
  for (let f = 0; f < n; f++) {
    const name = `f${String(f).padStart(4, '0')}`
    const pa = decodePng(readFileSync(path.join(dirA, `${name}.png`)))
    const pb = decodePng(readFileSync(path.join(dirB, `${name}.png`)))
    const pn = dirN && existsSync(path.join(dirN, `${name}.png`)) ? decodePng(readFileSync(path.join(dirN, `${name}.png`))) : null
    const same = pa.width === pb.width && pa.height === pb.height
    const row = { f, screen: !same ? { count: -1, most: 255, box: null } : pn ? diff3(pa.data, pb.data, pn.data, pa.width) : diff(pa.data, pb.data, pa.width) }
    for (const tag of ['lean', 'wave']) {
      const ca = A.frames[f].canvases[tag]
      const cb = B.frames[f].canvases[tag]
      if (!ca && !cb) continue
      if (!ca || !cb || ca.w !== cb.w || ca.h !== cb.h) {
        row[tag] = { count: -1, most: 255, box: null, note: `${ca ? `${ca.w}x${ca.h}` : 'none'} / ${cb ? `${cb.w}x${cb.h}` : 'none'}` }
        continue
      }
      const ra = gunzipSync(readFileSync(path.join(dirA, `${name}.${tag}.rgba.gz`)))
      const rb = gunzipSync(readFileSync(path.join(dirB, `${name}.${tag}.rgba.gz`)))
      const nf = dirN ? path.join(dirN, `${name}.${tag}.rgba.gz`) : null
      const rn = nf && existsSync(nf) ? gunzipSync(readFileSync(nf)) : null
      row[tag] = rn && rn.length === ra.length ? diff3(ra, rb, rn, ca.w) : diff(ra, rb, ca.w)
    }
    row.orderSame = A.frames[f].order === B.frames[f].order
    row.order = [A.frames[f].order, B.frames[f].order]
    rows.push(row)
    if (f % 25 === 0) process.stdout.write(`\r${path.basename(dirB)} ${f}/${n}   `)
  }
  process.stdout.write('\r')
  return { align, rows, lengths: [A.frames.length, B.frames.length] }
}

const summary = (r) => {
  const s = { frames: r.rows.length, screenFrames: 0, screenPx: 0, screenMost: 0, leanFrames: 0, leanMost: 0, waveFrames: 0, waveMost: 0, orderDiffers: [] }
  for (const row of r.rows) {
    if (row.screen.count) {
      s.screenFrames++
      s.screenPx = Math.max(s.screenPx, row.screen.count)
      s.screenMost = Math.max(s.screenMost, row.screen.most)
    }
    for (const tag of ['lean', 'wave'])
      if (row[tag]?.count) {
        s[`${tag}Frames`]++
        s[`${tag}Most`] = Math.max(s[`${tag}Most`], row[tag].most)
      }
    if (!row.orderSame) s.orderDiffers.push(row.f)
  }
  return s
}

const withNoise = !!noiseDir && existsSync(noiseDir)
const main = compare(a, b, withNoise ? noiseDir : null)
console.log(`frames ${main.lengths.join(' / ')}; marks (frame index, old / new): ${JSON.stringify(main.align)}`)
if (withNoise) console.log('old → old again (noise):', JSON.stringify(summary(compare(a, noiseDir))))
console.log(withNoise ? 'old → new, where the two olds agree:' : 'old → new:', JSON.stringify(summary(main)))
// Every frame that differs. With the noise: pixels the two olds agree on and new does not (a change
// in the look), and apart from them the pixels that were noise in that frame.
let changed = 0
for (const row of main.rows) {
  const parts = []
  for (const tag of ['screen', 'lean', 'wave']) {
    const d = row[tag]
    if (!d || (!d.count && !d.noisy)) continue
    if (d.count) changed++
    parts.push(`${tag} ${d.count}px max ${d.most}${d.box ? ` in ${d.box.join(',')}` : ''}${d.note ? ` ${d.note}` : ''}${d.noisy !== undefined ? ` (+${d.noisy}px in the noise)` : ''}${withNoise && d.count ? ' LOOK CHANGE' : ''}`)
  }
  if (!row.orderSame) parts.push(`order ${row.order[0] || '-'} → ${row.order[1] || '-'}`)
  if (parts.length) console.log(`f${row.f}: ${parts.join(' · ')}`)
}
if (withNoise) console.log(changed ? `${changed} frame layers differ where the two olds agree: a change in the look.` : 'No pixel differs where the two recordings of old agree: no change in the look.')
