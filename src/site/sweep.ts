// sweep — a page turns behind a band of colour.
//
// The landing page's slide is the one place this plays: the page leans in towards the slide while
// the docs load, a band breaks away from the top of the screen, and the docs are there behind it
// as it crosses. Nothing else on the site moves like this, and the chrome stays plain.
//
//   sweepPage({ at, keep, work, change })   // false: nothing plays, turn the page yourself
//
// Ported from glimm (glimm.dev, MIT, Noman Ijaz): the "Upgrade to Pro" demo on its front page, the
// one captioned "Click button". Taken from it, with its numbers:
//   · the band (FS in its core/shader.ts): a Gaussian crest, exp(−d² × 28), whose ends trail its
//     middle by 0.12 of the screen, coloured by a cosine palette read across a made-up slope of the
//     crest, with a short wake and a faint halo; the demo's palette (cyan, blue, indigo, purple);
//   · the reveal (playMaskedSweep): the View Transitions API holds a picture of the old page in
//     front of the new one, the browser's own cross-fade is turned off, and the old picture is cut
//     to what is still ahead of the band, on a polygon that follows the band's front. The band is
//     a layer of the transition of its own, so it keeps being drawn. A press, a scroll or a key
//     ends the transition at once, and the press goes on to what was under it;
//   · the timing (GlimmScope): while the work runs the page leans in to 0.32 of the way over
//     620 ms and the band peeks in at the top; when the work is done the lean snaps in fully
//     (440 ms for the whole way); then the page is let go over 220 ms as the band runs, 2700 ms
//     to the end of its travel, along 1 − (1 − k)^2.4, fading as (1 − k)^1.2.
// What is different, and why:
//   · the lean. glimm bends the page itself, drawn into a canvas by the browser (HTML-in-Canvas,
//     Chrome 157 and later). This leans a picture of it, `leanPage` of the kit, which every
//     browser with WebGL2 can do. The slide is left out of it and stays live: it is glass, and
//     glass is in no picture of the page;
//   · glimm's ripple under the band (the page pushed on as the crest passes) is not here: the two
//     pages are the transition's own pictures, and a picture the browser holds cannot be bent;
//   · the band crosses a whole screen, so the shader has lost its span and its feather. Where it
//     comes from is `SWEEP.from`: a side of the screen, or the place that was pressed, which it
//     leaves as a ring. Its colours can be four of your own (`SWEEP.colors`) in place of the
//     palette, and it can leave its colour on the edges of the screen where it has passed
//     (`SWEEP.edge`). The ring and the edges are after the "Center" wave of libraries.dev/waves
//     (Jakub Antalik), from recording it frame by frame and measuring the frames: a thin pale
//     line at the front, the brightest colour right behind it, a wake that deepens and thins out
//     towards where it came from, a faint dark haze ahead, specks of light in the wake, and on
//     the edges a colour that arrives pale, turns vivid, deepens and goes (`SWEEP.wake`, `line`,
//     `dots`). None of its code is here, and its lens, which bends and blurs the page along the
//     ring, is not either, for the reason above. All of it is tried out in /sweep-lab;
//   · the transition ends as soon as the band's front has left the screen (glimm holds it until
//     the band has faded), so the new page takes presses a second and a half sooner.
// It runs on the engine's frame. Nothing plays under reduced motion, without WebGL, or in a
// browser without view transitions: the caller turns the page as it did before.

import { clamp, getGlassEngine } from '@/components/liquid-glass/engine'
import { leanPage, type PageLean } from '@/components/liquid-glass/glass-gather'

/**
 * The turn. Times in ms: `gather` is how long the page takes to lean in while the work runs (and
 * the least the work is given), `snap` how long the rest of the way takes once it is done (the
 * whole way: less from where the lean already is), `release` how long the page takes to let go,
 * `run` how long the band travels, `ramp` how long it takes to come up to strength. `hold` is how
 * far in the page leans while it waits (0 to 1) and `peek` how far along its travel the band
 * waits. The band: `tight` is how narrow it is (higher is narrower), `curve` how far its ends
 * trail its middle (a share of the screen's height), `alpha` its strength at the crest,
 * `brightness` its colour on a light page and `dim` on a dark one, `swell` the highlights on the
 * crest. `palette` is a + b × cos(2π(c × t + d)), a triplet each. `from` is where the band comes
 * from: a side of the screen, or `center`, a ring that opens from the place that was pressed.
 * `colors` is four colours of your own (hex), run into one another in place of the palette; `null`
 * keeps the palette. `edge` is how far in from the edges of the screen the band leaves its colour
 * where it has passed (CSS px; 0: it leaves none). `tones` is how far the colours run across the
 * band's own width and along it (round a ring), so that it shows several of them at once
 * (0: the band is the colour of where it is on the screen, as glimm's is). `wake` turns the band
 * into a front with a wake, and is how long the wake is (CSS px; 0: the band is a crest, as
 * above); it needs `colors`, read from the back of the wake to its front: deep, vivid, light,
 * pale. `line` is how thick the pale line at the front is (CSS px) and `dots` how many specks of
 * light the wake carries (0 to 1). With a wake, `tones` is how uneven its length is, and `linger`
 * how long the colour stays on an edge: until the front is that many screens past it.
 */
export type SweepFrom = 'top' | 'bottom' | 'left' | 'right' | 'center'
const FROM: SweepFrom[] = ['top', 'bottom', 'left', 'right', 'center']

export const SWEEP = {
  from: 'top' as SweepFrom,
  colors: null as readonly string[] | null,
  edge: 0,
  tones: 0,
  wake: 0,
  line: 6,
  dots: 0,
  linger: 1.2,
  gather: 620,
  hold: 0.32,
  snap: 440,
  release: 220,
  run: 2700,
  ramp: 140,
  peek: 0.08,
  tight: 28,
  curve: 0.12,
  alpha: 1.1,
  brightness: 1.15,
  dim: 0.85,
  swell: 0.15,
  palette: {
    a: [0.3868, 0.4775, 0.9051],
    b: [0.3987, 0.2431, 0.0931],
    c: [0.5, 0.5, 0.5],
    d: [0.4333, 0.0268, 0.7671],
  },
}

/** How long the new page may take to be there inside the transition (ms): the browser paints nothing while it waits. */
const FREEZE = 200
/** What ends the transition at once: the page under it is wanted. */
const INPUT = ['pointerdown', 'wheel', 'keydown'] as const

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`

// (No backticks in here, not even in a comment: this is a template string.)
const FRAGMENT = `
precision mediump float;
uniform vec2  uRes;
uniform float uTime;
uniform float uProgress;    // 0..1 along the travel
uniform float uAlpha;
uniform float uTight;
uniform vec2  uTravel;      // where the crest starts and ends, in screens from the side it leaves
uniform float uFrom;        // 0 top, 1 bottom, 2 left, 3 right, 4 a ring from uOrigin
uniform vec2  uOrigin;      // where the ring opens, in pixels from the top left corner
uniform float uEdge;        // how far in from the edges its colour is left, in pixels (0: none)
uniform float uWake;        // how long the wake behind the front is, in pixels (0: a crest)
uniform float uLine;        // how thick the pale line at the front is, in pixels
uniform float uDots;        // how many specks of light the wake carries, 0..1
uniform float uDpr;
uniform float uLinger;      // how far past an edge the front is when its colour has gone, in screens
uniform float uTones;       // how far the colours run across the band and along it
uniform float uStops;       // 1: four colours of its own, 0: the palette
uniform vec3  uC0;
uniform vec3  uC1;
uniform vec3  uC2;
uniform vec3  uC3;
uniform float uHue;
uniform float uBrightness;
uniform float uSwell;
uniform float uCurve;       // how far the ends trail the middle, in screen heights
uniform float uCenter;      // where the curve centres, 0..1 across
uniform vec3  uPalA;
uniform vec3  uPalB;
uniform vec3  uPalC;
uniform vec3  uPalD;

#define PI 3.14159265359

vec3 pal(float t) {
  if (uStops < 0.5) return uPalA + uPalB * cos(2.0 * PI * (uPalC * t + uPalD));
  // Four colours in a ring, each run into the next.
  float f = fract(t) * 4.0;
  float k = smoothstep(0.0, 1.0, fract(f));
  if (f < 1.0) return mix(uC0, uC1, k);
  if (f < 2.0) return mix(uC1, uC2, k);
  if (f < 3.0) return mix(uC2, uC3, k);
  return mix(uC3, uC0, k);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 s = vec2(uv.x, 1.0 - uv.y);   // from the top left corner
  float pos = uTravel.x + uProgress * (uTravel.y - uTravel.x);
  float cross = s.x;
  float unit = uRes.y;   // what d is measured in, in pixels
  float d;
  if (uFrom > 3.5) {
    // A ring: how far out from where it opened, in screen heights.
    d = distance(s * uRes, uOrigin) / uRes.y - pos;
  } else {
    // A band: away from the side it leaves, down the screen from the top.
    bool sideways = uFrom > 1.5;
    float axis = sideways ? s.x : s.y;
    if (sideways) cross = s.y;
    if (mod(uFrom, 2.0) > 0.5) axis = 1.0 - axis;
    float shape = sideways ? uRes.x / uRes.y : uRes.y / uRes.x;
    if (sideways) unit = uRes.x;

    // The ends trail the middle on a parabola.
    float c = (cross - uCenter) / 0.5;
    float cc = clamp(c, -1.0, 1.0);
    d = axis - pos + uCurve * cc * cc;
    // Measured square to the band, not along its travel: its slanted ends would come out thinner.
    float bend = 2.0 * uCurve * cc / 0.5 * step(abs(c), 1.0) * shape;
    d /= sqrt(1.0 + bend * bend);
  }
  if (uWake > 0.5 && uStops > 0.5) {
    // A front with a wake. From the front back: a pale line, the light colour, the vivid one,
    // then the deep one thinning out; ahead of it, a faint dark haze.
    float far = d * unit;
    vec2 at = s * uRes;
    float turn = uFrom > 3.5 ? atan(at.y - uOrigin.y, at.x - uOrigin.x) / (2.0 * PI) : cross;
    float uneven = 1.0 + uTones * (sin(turn * 2.0 * PI * 3.0 + uTime * 0.6) * 0.18 + sin(turn * 2.0 * PI * 7.0 - uTime * 0.4) * 0.08);
    float b = max(-far, 0.0) / (uWake * uneven);
    float a = max(far, 0.0) / (uWake * 0.3);
    vec3 wakeCol = b < 0.07 ? mix(uC3, uC2, b / 0.07) : b < 0.22 ? mix(uC2, uC1, (b - 0.07) / 0.15) : mix(uC1, uC0, clamp((b - 0.22) / 0.4, 0.0, 1.0));
    float wakeA = step(far, 0.0) * min(0.9 * exp(-b * 4.5) + 0.35 * (1.0 - smoothstep(0.35, 1.0, b)), 1.0);
    float hazeA = step(0.0, far) * 0.45 * exp(-a * a * 1.6);
    vec3 rgb = uC0 * 0.45 * hazeA + wakeCol * wakeA;
    float alpha = hazeA + wakeA;

    // Specks of light in the wake, each in a cell of its own, coming and going.
    vec2 cell = floor(at / (16.0 * uDpr));
    float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    vec2 spot = (cell + 0.2 + 0.6 * vec2(fract(h * 17.0), fract(h * 71.0))) * 16.0 * uDpr;
    float speck = step(1.0 - uDots * 0.35, h) * (1.0 - smoothstep(0.5 * uDpr, 1.5 * uDpr, distance(at, spot)));
    speck *= (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0)) * step(far, 0.0) * (1.0 - smoothstep(0.1, 1.0, b));
    rgb = rgb * (1.0 - speck) + vec3(speck);
    alpha = alpha * (1.0 - speck) + speck;

    // The colour it leaves on the edges of the screen: pale as it arrives, then vivid, then deep, then gone.
    float behindIt = max(-d, 0.0);
    float inset = min(min(at.x, uRes.x - at.x), min(at.y, uRes.y - at.y)) / max(uEdge, 1.0);
    float age = clamp(behindIt / uLinger, 0.0, 1.0);
    vec3 rimCol = age < 0.12 ? mix(uC3, uC2, age / 0.12) : age < 0.4 ? mix(uC2, uC1, (age - 0.12) / 0.28) : mix(uC1, uC0, (age - 0.4) / 0.6);
    rimCol = mix(rimCol, uC0, clamp(inset * 0.6, 0.0, 1.0));
    float rimA = exp(-inset * inset) * smoothstep(0.0, 0.04, behindIt) * (1.0 - smoothstep(0.55, 1.0, age)) * step(0.5, uEdge);
    rgb = rgb * (1.0 - rimA) + rimCol * rimA;
    alpha = alpha * (1.0 - rimA) + rimA;

    // The line at the front, over all of it.
    float line = 0.85 * exp(-far * far / (uLine * uLine));
    rgb = rgb * (1.0 - line) + mix(uC3, vec3(1.0), 0.6) * line;
    alpha = alpha * (1.0 - line) + line;

    float k = min(uAlpha, 1.0);
    gl_FragColor = vec4(rgb * uBrightness * k, alpha * k);
    return;
  }

  float band = exp(-d * d * uTight);

  // The slope of the crest, as if it stood up from the page: the colours turn with it.
  float slope = -2.0 * d * uTight * band;
  vec3 N = normalize(vec3(0.0, -slope * 0.18, 1.0));

  // A short, faint wake behind the crest, and a halo while it is mid-screen.
  float behind = max(-d, 0.0);
  float trail = smoothstep(0.0, 0.08, behind) * (1.0 - smoothstep(0.12, 0.65, behind)) * 0.10;
  float halo = exp(-d * d * 2.5) * 0.05 * 4.0 * uProgress * (1.0 - uProgress);
  // The colour it leaves on the edges of the screen, where it has passed.
  vec2 px = s * uRes;
  float inset = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)) / max(uEdge, 1.0);
  float rim = exp(-inset * inset) * smoothstep(0.0, 0.12, behind) * step(0.5, uEdge);
  float intensity = clamp(max(band, trail) + halo * (1.0 - band) + rim, 0.0, 1.0);

  float ripple = sin(cross * 12.0 + uv.y * 3.0 + uTime * 0.40) * 0.015;
  float t = N.y * 0.08 + uv.y * 0.90 + cross * 0.16 + ripple + uHue + uTime * 0.04;
  // Several tones at once: the colours run across the band, front to back, and drift along it.
  float along = uFrom > 3.5 ? atan(s.y * uRes.y - uOrigin.y, s.x * uRes.x - uOrigin.x) / (2.0 * PI) : cross;
  t += uTones * (d * 2.4 + sin(along * 2.0 * PI * 2.0 + uTime * 0.30) * 0.14 + sin(along * 2.0 * PI * 5.0 - uTime * 0.22) * 0.06);
  // Neighbouring hues run into one another instead of standing in lanes (less so with tones on: they would run into one).
  float near = mix(0.18, 0.05, clamp(uTones, 0.0, 1.0));
  vec3 col = (pal(t) * 0.50 + pal(t - near) * 0.25 + pal(t + near) * 0.25) * uBrightness;

  vec3 H = normalize(normalize(vec3(0.35, 0.55, 0.9)) + vec3(0.0, 0.0, 1.0));
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0);
  float spec = pow(clamp(dot(N, H), 0.0, 1.0), 80.0);

  // Weaker as it comes on and as it leaves the screen.
  float entry = mix(0.2, 1.0, 4.0 * uProgress * (1.0 - uProgress));
  float bodyA = intensity * uAlpha * entry;
  float high = band * uAlpha * entry * uSwell;
  vec3 emit = (col * fresnel * 0.55 + vec3(spec) * 1.1) * high;
  gl_FragColor = vec4(col * bodyA + emit, min(bodyA + (fresnel * 0.4 + spec * 0.9) * high, 1.0));
}`

type Band = {
  canvas: HTMLCanvasElement
  gl: WebGLRenderingContext
  at: Record<string, WebGLUniformLocation | null>
  hue: number
  born: number
}

let band: Band | null | undefined

/** The one band of the site: its canvas, its context and its program, made on the first sweep. `null`: no WebGL. */
function bandOf(): Band | null {
  if (band !== undefined) return band
  band = null
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }
  const vs = compile(gl.VERTEX_SHADER, VERTEX)
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT)
  const program = gl.createProgram()
  if (!vs || !fs || !program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('[sweep] the band shader failed to compile', gl.getShaderInfoLog(fs))
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const attr = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
  const at: Band['at'] = {}
  for (const name of ['uRes', 'uTime', 'uProgress', 'uAlpha', 'uTight', 'uTravel', 'uHue', 'uBrightness', 'uSwell', 'uCurve', 'uCenter', 'uFrom', 'uOrigin', 'uEdge', 'uWake', 'uLine', 'uDots', 'uDpr', 'uLinger', 'uTones', 'uStops', 'uC0', 'uC1', 'uC2', 'uC3', 'uPalA', 'uPalB', 'uPalC', 'uPalD']) at[name] = gl.getUniformLocation(program, name)
  // Over the whole screen and over everything; it takes no press, and no glass pictures it.
  canvas.setAttribute('aria-hidden', 'true')
  canvas.setAttribute('data-glass-skip', '')
  canvas.setAttribute('data-sweep-band', '')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483000;pointer-events:none;margin:0'
  // A context the GPU took back is made again on the next sweep.
  canvas.addEventListener('webglcontextlost', () => {
    canvas.remove()
    band = undefined
  })
  band = { canvas, gl, at, hue: Math.random() * 0.4, born: performance.now() }
  return band
}

const ease = (t: number) => t * t * (3 - 2 * t)
/** A hex colour as the shader takes it. */
const rgb = (hex: string) => {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16) || 0
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as const
}
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

/** A press that ended the transition landed on its pictures: it is handed on to what was under it. */
function handOn(press: PointerEvent) {
  const onClick = (event: MouseEvent) => {
    stop()
    if (event.target !== document.documentElement) return
    const target = document.elementFromPoint(press.clientX, press.clientY)
    if (!(target instanceof HTMLElement) || target === document.documentElement) return
    event.stopImmediatePropagation()
    target.closest<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex]')?.focus({ preventScroll: true })
    target.click()
  }
  const timer = setTimeout(() => stop(), 1500)
  const stop = () => {
    clearTimeout(timer)
    removeEventListener('click', onClick, true)
  }
  addEventListener('click', onClick, true)
}

let playing = false

export type SweepOptions = {
  /** What the page leans in towards: a point of the viewport, CSS px. */
  at: { x: number; y: number }
  /** The element that was pressed: it is left as it is while the page leans in around it. */
  keep?: Element
  /** How far the lean reaches, as `leanPage` takes it (CSS px; default: the shorter side of the screen). */
  span?: number
  /** What the page waits on. It leans in for as long as this takes, and the band leaves when it settles. */
  work: Promise<unknown>
  /** Turns the page. It runs inside the view transition, so what it returns is waited for (200 ms at most). */
  change: () => unknown
}

/**
 * Turns the page behind a band. `false` when nothing plays (reduced motion, no WebGL, no view
 * transitions, a hidden page, or a sweep already on the screen): `change` is not called then.
 */
export function sweepPage({ at: point, keep, span, work, change }: SweepOptions): boolean {
  if (typeof document === 'undefined' || document.hidden || playing) return false
  if (typeof document.startViewTransition !== 'function') return false
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const engine = getGlassEngine()
  const b = engine && bandOf()
  if (!engine || !b) return false
  playing = true
  const { canvas, gl, at } = b
  const root = document.documentElement
  const W = innerWidth
  const H = innerHeight
  const dpr = Math.min(2, devicePixelRatio || 1)

  let lean: PageLean | null = leanPage(point, { span: span ?? Math.min(W, H), keep })

  // Where the band comes from. A band is measured along the side it crosses (top and bottom: the
  // screen's height, left and right: its width), a ring in screen heights out from the point.
  const from = SWEEP.from
  const ring = from === 'center'
  const sideways = from === 'left' || from === 'right'
  const far = from === 'bottom' || from === 'right'
  /** How long the band is still seen behind its crest: until its edge is under a hundredth. */
  const waked = SWEEP.wake > 0 && !!SWEEP.colors?.length
  // (With a wake it goes on until the colour on the last edge has gone: that colour ages by how far behind the front it is.)
  const linger = Math.max(0.2, SWEEP.linger)
  const tail = waked ? linger : Math.max(0.2, Math.sqrt(4.6 / SWEEP.tight))
  /** The farthest corner of the screen from the point, in screen heights. */
  const reach = Math.hypot(Math.max(point.x, W - point.x), Math.max(point.y, H - point.y)) / H
  // The crest's travel: a band starts off the screen and goes on past the other side, its
  // trailing ends with it; a ring opens from nothing and goes on past the farthest corner.
  const travel = ring ? { start: 0, end: reach + tail } : { start: -0.2, end: 1 + tail + SWEEP.curve }
  const center = clamp(sideways ? point.y / H : point.x / W)
  /** A place of the screen, from how far across the band it is and how far along its travel. */
  const place = (across: number, along: number): [number, number] => {
    const a = far ? 1 - along : along
    return sideways ? [a * W, across * H] : [across * W, a * H]
  }
  /** What is still ahead of the band at `k` of its travel, as a polygon of the screen (moved by dx, dy for a layer that is not at its corner). */
  const ahead = (k: number, dx = 0, dy = 0) => {
    const pos = travel.start + (travel.end - travel.start) * k
    const points: string[] = []
    const add = (x: number, y: number) => points.push(`${(x - dx).toFixed(1)}px ${(y - dy).toFixed(1)}px`)
    if (ring) {
      // The screen with a hole in it: its corners, then round the ring.
      const corners = [[-0.02, -0.02], [1.02, -0.02], [1.02, 1.02], [-0.02, 1.02], [-0.02, -0.02]]
      for (const [x, y] of corners) add(x * W, y * H)
      for (let i = 0; i <= 48; i++) {
        const turn = (i / 48) * Math.PI * 2
        add(point.x + Math.cos(turn) * pos * H, point.y + Math.sin(turn) * pos * H)
      }
      return `polygon(evenodd, ${points.join(', ')})`
    }
    for (let i = 0; i <= 32; i++) {
      const u = -0.02 + (1.04 * i) / 32
      const cc = clamp((u - center) / 0.5, -1, 1)
      add(...place(u, pos - SWEEP.curve * cc * cc))
    }
    add(...place(1.02, pos + 3))
    add(...place(-0.02, pos + 3))
    return `polygon(${points.join(', ')})`
  }
  /** The band's front has left the screen from here on: nothing of the old page is left. */
  const gone = ((ring ? reach : 1 + SWEEP.curve) - travel.start) / (travel.end - travel.start)

  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.uniform2f(at.uRes, canvas.width, canvas.height)
  gl.uniform1f(at.uTight, SWEEP.tight)
  gl.uniform2f(at.uTravel, travel.start, travel.end)
  gl.uniform1f(at.uHue, b.hue)
  gl.uniform1f(at.uBrightness, root.getAttribute('data-theme') === 'dark' ? SWEEP.dim : SWEEP.brightness)
  gl.uniform1f(at.uSwell, SWEEP.swell)
  gl.uniform1f(at.uCurve, SWEEP.curve)
  gl.uniform1f(at.uCenter, center)
  gl.uniform1f(at.uFrom, FROM.indexOf(from))
  gl.uniform2f(at.uOrigin, point.x * dpr, point.y * dpr)
  gl.uniform1f(at.uEdge, SWEEP.edge * dpr)
  gl.uniform1f(at.uTones, SWEEP.tones)
  gl.uniform1f(at.uWake, SWEEP.wake * dpr)
  gl.uniform1f(at.uLine, Math.max(0.5, SWEEP.line) * dpr)
  gl.uniform1f(at.uDots, SWEEP.dots)
  gl.uniform1f(at.uDpr, dpr)
  gl.uniform1f(at.uLinger, linger)
  const colors = SWEEP.colors?.length ? SWEEP.colors : null
  gl.uniform1f(at.uStops, colors ? 1 : 0)
  if (colors) for (let i = 0; i < 4; i++) gl.uniform3f(at[`uC${i}`], ...rgb(colors[i % colors.length]))
  const { a, b: pb, c, d } = SWEEP.palette
  gl.uniform3f(at.uPalA, a[0], a[1], a[2])
  gl.uniform3f(at.uPalB, pb[0], pb[1], pb[2])
  gl.uniform3f(at.uPalC, c[0], c[1], c[2])
  gl.uniform3f(at.uPalD, d[0], d[1], d[2])
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  document.body.appendChild(canvas)

  /** waiting: the work runs · snap: it is done, the lean goes all the way in · turn: the browser is swapping the pages · run: the band crosses. */
  let phase: 'waiting' | 'snap' | 'turn' | 'run' = 'waiting'
  const began = performance.now()
  let readyAt = 0
  let snapFrom = 0
  let runAt = 0
  let rampFrom = 1
  let breakFrom = 1
  let now = { gather: 0, haze: 0, progress: 0, strength: 0 }

  let transition: ViewTransition | null = null
  let clips: Animation[] = []
  const release = (event: Event) => {
    transition?.skipTransition()
    if (event instanceof PointerEvent && event.isPrimary && event.button === 0) handOn(event)
  }
  /** The transition is over: its pictures have gone, and the page is the page again. */
  const settle = () => {
    transition = null
    for (const clip of clips) clip.cancel()
    clips = []
    for (const type of INPUT) removeEventListener(type, release, true)
    root.removeAttribute('data-sweep')
  }
  const run = () => {
    runAt = performance.now()
    rampFrom = now.strength
    breakFrom = now.gather
    phase = 'run'
  }
  /** The pages are swapped inside a view transition, and the band runs once its pictures are up. */
  const turn = () => {
    phase = 'turn'
    // The page under the lean is about to be another page: its picture stays as it is.
    lean?.still()
    root.setAttribute('data-sweep', '')
    let changed: Promise<unknown> = Promise.resolve()
    let late = false
    const vt = document.startViewTransition(async () => {
      changed = Promise.resolve().then(change)
      late = !(await Promise.race([changed.then(() => true, () => true), wait(FREEZE).then(() => false)]))
    })
    transition = vt
    vt.finished.catch(() => {}).then(settle)
    vt.ready.then(
      () => {
        // A page that took too long is not waited for under a still picture: the band runs over it once it is there.
        if (late) {
          vt.skipTransition()
          changed.catch(() => {}).then(() => requestAnimationFrame(run))
          return
        }
        const clip = (pseudoElement: string, dx = 0, dy = 0) => {
          try {
            const animation = root.animate({ clipPath: [ahead(0, dx, dy), ahead(1, dx, dy)] }, { duration: 1000, fill: 'both', easing: 'linear', pseudoElement })
            animation.pause()
            clips.push(animation)
          } catch {}
        }
        clip('::view-transition-old(root)')
        // The lean is a picture of the old page too, and is cut where the old page is.
        const box = lean?.canvas.getBoundingClientRect()
        if (box) clip('::view-transition-new(sweep-lean)', box.left, box.top)
        for (const type of INPUT) addEventListener(type, release, { capture: true, passive: true })
        run()
      },
      // No transition after all (the browser skipped it): the band still runs, over the new page.
      () => changed.catch(() => {}).then(run),
    )
  }

  const finish = () => {
    lean?.end()
    lean = null
    transition?.skipTransition()
    canvas.remove()
    playing = false
  }
  work.then(
    () => {
      readyAt = performance.now()
      snapFrom = now.gather
      phase = 'snap'
    },
    // The work failed: the page is let go and nothing turns.
    finish,
  )

  engine.drive(() => {
    if (!playing) return false
    const time = performance.now()
    let { gather, haze, progress, strength } = now
    if (phase === 'waiting' || phase === 'snap') {
      const pull = clamp((time - began) / SWEEP.gather)
      gather = SWEEP.hold * ease(pull) * pull
      haze = 0
      strength = 0.55 * ease(pull)
      progress = SWEEP.peek * ease(pull)
      if (phase === 'snap') {
        const length = SWEEP.snap * (1 - snapFrom)
        const k = length > 0 ? clamp((time - readyAt) / length) : 1
        gather = snapFrom + (1 - snapFrom) * ease(k)
        haze = ease(k)
        strength = Math.max(strength, ease(k))
        if (k >= 1) turn()
      }
    } else if (phase === 'run') {
      const since = time - runAt
      const k = clamp(since / SWEEP.run)
      gather = breakFrom * Math.max(0, 1 - since / SWEEP.release) ** 2
      haze = gather
      progress = SWEEP.peek + (1 - SWEEP.peek) * (1 - (1 - k) ** 2.4)
      // A crest fades all the way along; a front with a wake stays whole while it crosses, and goes at the end.
      strength = (waked ? 1 - ease(clamp((k - 0.7) / 0.3)) : (1 - k) ** 1.2) * (rampFrom + (1 - rampFrom) * ease(clamp(since / SWEEP.ramp)))
      // The page has been let go. (Not while the transition is up: the lean is one of its layers,
      // and a layer taken out of the page ends the whole transition there and then.)
      if (gather <= 0 && lean && !transition) {
        lean.end()
        lean = null
      }
      for (const clip of clips) clip.currentTime = clamp(progress) * 1000
      if (transition && progress >= gone) transition.skipTransition()
      if (k >= 1) {
        finish()
        return false
      }
    }
    now = { gather, haze, progress, strength }
    lean?.lean(gather, haze)
    gl.uniform1f(at.uTime, (time - b.born) / 1000)
    gl.uniform1f(at.uProgress, progress)
    gl.uniform1f(at.uAlpha, clamp(strength * SWEEP.alpha, 0, 1.5))
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    return true
  })
  return true
}
