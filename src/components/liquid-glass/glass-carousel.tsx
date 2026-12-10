'use client'

// GlassCarousel — a row of slides you browse by dragging, flicking, a trackpad swipe, the arrow
// keys, or the controls under it. The current slide sits in the middle; its neighbours stay in
// view at the sides, smaller and dimmer the further they are, as a hint that there is more. Under
// the row: a pill of dots whose current one is a bar, and round buttons of glass, the kit's own
// GlassButton, for previous and next (and for play and pause, when the carousel turns by itself:
// then the bar fills as the slide's time runs).
//
//   <GlassCarousel aria-label="New in the shop">
//     <GlassCarouselSlides>
//       <GlassCarouselItem>…</GlassCarouselItem>
//       <GlassCarouselItem>…</GlassCarouselItem>
//     </GlassCarouselSlides>
//     <GlassCarouselControls />
//   </GlassCarousel>
//
// A slide is as wide as `slideSize` says (`min(80cqw, 340px)` unless you say: `cqw` is a share
// of the carousel's own width), and what it shows is its children's business: a card, a picture.
// GlassCarouselControls with nothing in it is the row described above; write its children
// yourself (GlassCarouselPlay, GlassCarouselIndicators, GlassCarouselPrevious, GlassCarouselNext)
// to leave some out or to order them differently. `interval` (ms) on the carousel adds the play
// button to that row; `defaultPlaying` starts it turning.
//
// The look and its numbers (how much a neighbour shrinks and dims, the sizes and the spacing) are
// those of Arc UI's Carousel (uiarc.dev/components/carousel, MIT, © Arc UI), read from its source.
// The dots are those of Chánh Đại's Apple Carousel (chanhdai.com/components/apple-carousel, MIT),
// read from its source too and brought to this row's 48 px (32 in a carousel under 420 px wide): a pill that holds them (here of the
// buttons' glass, as a surface), the current
// one three dots wide, its width changing over 400 ms, and a fill that runs along it from its
// start over the time a slide is shown. What moves the slides is not: here that is UI SDK's
// carousel (native scrolling and snapping, the drag and its rubber band, the keyboard, the loop,
// rotation and its pauses, ARIA), and this file only reads where the slides are, every frame they
// move, and writes each one's size and dimness from it (CAROUSEL).
//
// At the window's two ends the slides go out of focus and fade away instead of being cut off: a
// progressive blur, after Skiper UI's (Skiper 41, skiper-ui.com, by @gurvinder-singh02), in four
// layers of `backdrop-filter`, each in its own band and twice as blurred as the one inside it,
// under a mask that fades the window itself, so it needs no colour of the page behind it. The
// blur is there from Tailwind's `sm` up: on a phone a backdrop blur over a row that moves
// stutters, and the ends only fade. `fade={false}` on GlassCarouselSlides cuts the slides off.
//
// `bend` on GlassCarouselSlides puts thick glass on the two ends as well, under the blur and the
// fade (or alone, with `fade={false}`): a slide that passes
// under it is pushed towards the middle, more along its middle line than at its top and bottom,
// and its colours part, as through the rim of a lens. The law of that bend (a push and a swell that both fall off
// exponentially from each edge) is that of HorizonX's Glass Edge Slider
// (horizonx.so/tools/glass-edge-slider), read off its running preview; nothing else of it is
// here. Theirs is one canvas that draws pictures; here the slides stay DOM, and only the two ends
// are drawn: each slide is pictured once (dom-snapshot.ts), a small WebGL2 canvas over each end
// draws those pictures bent, and the slides themselves are masked out under it. The bend comes
// to exactly nothing before the glass's inner end, and over the rest the glass fades into the
// slides themselves, so no line shows where the canvas meets the page. Without WebGL2
// the ends only blur and fade. What a slide shows is pictured when it is laid out, resized or its content
// changes: a hover state or a video inside a slide does not show under the glass.
// Needs @ui-sdk/core and @ui-sdk/react. COPY VERBATIM. MIT — https://github.com/bilalgursen/liquid-glass

import {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselViewport,
  createCarouselController,
  type CarouselController,
  type CarouselItemState,
} from '@ui-sdk/react/carousel'
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ComponentProps, type ReactNode } from 'react'

import { drawDom } from './dom-snapshot'
import { GlassButton } from './glass-button'
import { GlassLayer, type GlassMaterial } from './glass-layer'

export { createCarouselController }

/** The look, in numbers (Arc UI's Carousel). */
export const CAROUSEL = {
  /** A slide one whole step from the middle: its scale and its opacity. Further ones stay there. */
  scale: 0.9,
  dim: 0.5,
  /** A dot and the current one's bar: their width (px), and how long and on what curve one becomes the other (Chánh Đại's Apple Carousel). */
  dot: 8,
  bar: 24,
  /** The same in a carousel narrower than `narrow` (px), where the controls are 32 px and not 48. */
  small: { dot: 6, bar: 18 },
  narrow: 420,
  morph: '400ms cubic-bezier(0.645, 0.045, 0.355, 1)',
  /** A press that moves less than this (px) is a tap: on a neighbour, it brings that slide to the middle. */
  slop: 6,
  /** The ends of the window, where the slides blur and fade: how wide each is, the blur at the very edge (px), and in how many layers it gets there. */
  edge: 'clamp(3rem, 20cqw, 10rem)',
  blur: 12,
  layers: 4,
  /**
   * The glass on the ends (`bend`), in shares of a slide's width. The law is that of HorizonX's
   * Glass Edge Slider; the numbers are ours, set in /carousel-lab on 2026-12-10 (theirs: push
   * 0.38, reach 0.132, swell 0.31, swellReach 0.157, bow 0.04, and no split): a long, soft push
   * that bows strongly along the middle line, hardly any swell, and the colours parted wide.
   * How far the edge pushes what is under it towards the middle (`push`) and over what length that
   * falls to 1/e (`reach`); how much taller a slide is at the very edge (`swell`) and that one's
   * length (`swellReach`); how much stronger the push is along the middle line than at the slides'
   * top and bottom (`bow`); and how deep the glass is, in reaches (`depth`): there the bend is
   * nothing. A window with less room beside its middle slide than
   * that gets a shallower glass of the same shape. `split` is ours: how far the glass parts the
   * colours, as a share of the push (red is pushed that much more, blue that much less; 0: not at
   * all). Tuned in /carousel-lab.
   */
  bend: { push: 2, reach: 2, swell: 0.04, swellReach: 1.915, bow: 4, depth: 4.55, split: 0.89 },
  /** How long the slides go on being read after the last time they were seen to move (ms): a spring's slow end falls within it. */
  watch: 240,
}

export type GlassCarouselProps = {
  children?: ReactNode
  className?: string
  /** A slide's width, as a CSS length (default `min(80cqw, 340px)`; `cqw` is a share of the carousel's width). */
  slideSize?: string
} & Omit<ComponentProps<typeof Carousel>, 'children' | 'className' | 'render' | 'align' | 'slidesPerPage' | 'orientation'>

export type GlassCarouselSlidesProps = {
  children?: ReactNode
  /** The window onto the slides (its corners: `rounded-[20px]` by default). */
  className?: string
  /** The row of slides inside it (the gap between two: `gap-4` by default). */
  contentClassName?: string
  /** The slides go out of focus and fade away at the window's two ends (default true). `false` cuts them off. */
  fade?: boolean
  /**
   * Thick glass on the window's two ends, which bends the slides that pass under it; the blur and
   * the fade lie over it (default false). `true` is the kit's glass (`CAROUSEL.bend`); an object
   * changes some of its numbers.
   */
  bend?: boolean | Partial<typeof CAROUSEL.bend>
} & Omit<ComponentProps<typeof CarouselViewport>, 'children' | 'className' | 'render'>

export type GlassCarouselItemProps = {
  /** What the slide shows, or a function of its state: its `index`, whether it is `active` (the current one) and `inView`. */
  children?: ReactNode | ((state: CarouselItemState) => ReactNode)
  className?: string
} & Omit<ComponentProps<typeof CarouselItem>, 'children' | 'className' | 'render'>

export type GlassCarouselControlsProps = {
  /** The controls, when you write them yourself. Left out: play (when the carousel has an `interval`), the dots, previous and next. */
  children?: ReactNode
  className?: string
} & Omit<ComponentProps<'div'>, 'children' | 'className'>

type Disc = {
  className?: string
  /** The button's glass: `clear` bends the page behind it, `tinted` takes its colour from your `bg-*` class (default `clear`). */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the page behind it (0–1). */
  tint?: number
}

export type GlassCarouselIndicatorsProps = Disc & {
  /** How many slides there are, for the first paint on the server: the carousel knows only once it has measured them. */
  count?: number
  /** Names a slide's dot for screen readers (default `Slide 1`, `Slide 2`…). */
  label?: (slide: number) => string
} & Omit<ComponentProps<typeof CarouselIndicatorGroup>, 'children' | 'className' | 'render'>

export type GlassCarouselStepProps = Disc & { children?: ReactNode } & Omit<ComponentProps<typeof CarouselPrevious>, 'children' | 'className' | 'render'>

export type GlassCarouselPlayProps = Disc & {
  /** What the button is called while the carousel stands still and while it turns (default `Start slide rotation`, `Pause slide rotation`). */
  labels?: { play: string; pause: string }
} & Omit<ComponentProps<typeof CarouselPlayToggle>, 'children' | 'className' | 'render'>

/** What the parts under a carousel need of it. */
const Shared = createContext<{ controller: CarouselController; rotates: boolean }>({ controller: null as unknown as CarouselController, rotates: false })

/** The window fades to nothing over each end. */
const FADE = `linear-gradient(to right, transparent, black ${CAROUSEL.edge}, black calc(100% - ${CAROUSEL.edge}), transparent)`

// The current dot is a bar, and its fill runs along it from its start while the carousel turns by
// itself, over the time a slide is shown (UI SDK's --carousel-interval on the carousel); it waits
// while the turning is paused (the pointer over the carousel, the tab hidden), and a carousel
// that stands still shows the bar full. The slides are written by GlassCarouselSlides; before it
// has read them once (the server's paint) the neighbours are already small and dim.
const CAROUSEL_CSS = `
[data-glass-carousel-face]{transform-origin:50% 50%;will-change:scale,opacity}
[data-glass-carousel-item]:not([data-active])>[data-glass-carousel-face]{scale:${CAROUSEL.scale};opacity:${CAROUSEL.dim}}
[data-glass-carousel-item] img{-webkit-user-drag:none}
[data-glass-carousel-bent]>[data-glass-carousel-window]{--b:var(--glass-carousel-bend);--m:var(--glass-carousel-meet);-webkit-mask-image:linear-gradient(to right,transparent var(--b),black var(--m),black calc(100% - var(--m)),transparent calc(100% - var(--b)));mask-image:linear-gradient(to right,transparent var(--b),black var(--m),black calc(100% - var(--m)),transparent calc(100% - var(--b)))}
[data-glass-carousel-glass]{visibility:hidden}
[data-glass-carousel-bent]>[data-glass-carousel-glass]{visibility:visible}
[data-glass-carousel-dot]>span{width:${CAROUSEL.dot}px;transition:width ${CAROUSEL.morph},background-color 150ms ease}
[data-glass-carousel-dot][data-selected]>span{width:${CAROUSEL.bar}px}
@container (max-width:${CAROUSEL.narrow}px){[data-glass-carousel-dot]>span{width:${CAROUSEL.small.dot}px}[data-glass-carousel-dot][data-selected]>span{width:${CAROUSEL.small.bar}px}}
[data-glass-carousel-fill]{transform:scaleX(0);transform-origin:0 50%}
[dir=rtl] [data-glass-carousel-fill]{transform-origin:100% 50%}
[data-glass-carousel-dot][data-selected] [data-glass-carousel-fill]{transform:scaleX(1)}
@keyframes glass-carousel-fill{from{transform:scaleX(0)}}
[data-glass-carousel][data-playing] [data-glass-carousel-dot][data-selected] [data-glass-carousel-fill]{animation:glass-carousel-fill var(--carousel-interval,5000ms) linear both}
[data-glass-carousel][data-paused] [data-glass-carousel-fill]{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){[data-glass-carousel-fill]{animation:none!important}[data-glass-carousel-dot]>span{transition:background-color 150ms ease}}
`

/** The side room that puts a slide in the middle of the carousel; the controls line up with that slide's edges. */
const ROOM = 'px-[calc((100cqw-var(--glass-carousel-slide))/2)]'

export function GlassCarousel({ children, className = '', slideSize = 'min(80cqw, 340px)', controller, style, ...rest }: GlassCarouselProps) {
  // (A controller of its own unless you bring one: a tap on a neighbour goes through it.)
  const [own] = useState(createCarouselController)
  const shared = { controller: controller ?? own, rotates: rest.interval !== undefined || rest.playing !== undefined || !!rest.defaultPlaying }
  return (
    <Shared.Provider value={shared}>
      <style href="liquid-glass-carousel" precedence="default">
        {CAROUSEL_CSS}
      </style>
      <Carousel
        data-glass-carousel=""
        align="center"
        controller={shared.controller}
        className={`@container grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-4 ${className}`}
        style={{ ...(style as CSSProperties), ['--glass-carousel-slide' as string]: slideSize }}
        {...rest}
      >
        {children}
      </Carousel>
    </Shared.Provider>
  )
}

/**
 * The window onto the slides, and the row inside it. It reads where the slides are while they
 * move and writes each one's size and dimness from that.
 */
/** One end's blur: every layer shows in its own band, and blurs twice as much as the one inside it. */
function Blur({ side }: { side: 'left' | 'right' }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 hidden select-none sm:block" style={{ [side]: 0, width: CAROUSEL.edge }}>
      {Array.from({ length: CAROUSEL.layers }, (_, i) => {
        const mask = `linear-gradient(to ${side}, transparent ${(i / CAROUSEL.layers) * 100}%, black ${((i + 1) / CAROUSEL.layers) * 100}%)`
        const blur = `blur(${CAROUSEL.blur / 2 ** (CAROUSEL.layers - 1 - i)}px)`
        return <div key={i} className="absolute inset-0" style={{ maskImage: mask, WebkitMaskImage: mask, backdropFilter: blur, WebkitBackdropFilter: blur }} />
      })}
    </div>
  )
}

/** The most slides the glass at the ends draws (a uniform array's length). */
const BENT = 16
/** The share of the glass's depth, at its inner end, over which it fades into the slides themselves. */
const MEET = 0.4
/** Clear room around a slide's picture among the others (device px), so one never shows in its neighbour's blur. */
const GUTTER = 8

const BEND_VERTEX = `#version 300 es
in vec2 p;
void main(){gl_Position=vec4(p,0.,1.);}`

// A point of the glass shows the page at another point: pushed towards the window's middle by an
// amount that falls off exponentially from the edge (so much at the edge itself that the picture
// turns over there), and nearer the middle line, so what is under the edge looks taller. Both are
// brought to exactly nothing at the glass's inner end (uDepth). Then: which slide is at that
// point, and its picture's colour there.
const BEND_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uOrigin,uWindow,uAtlas,uCell;
uniform float uRatio,uCanvas,uDepth,uMeet,uPush,uReach,uSwell,uSwellReach,uBow,uCols,uSplit;
uniform int uCount;
uniform vec4 uBox[${BENT}];
uniform vec2 uLook[${BENT}];
uniform sampler2D uPictures;
out vec4 o;
float fall(float d,float l){float e=exp(-uDepth/l);return max(0.,(exp(-d/l)-e)/(1.-e));}
vec4 slide(vec2 s,vec2 gx,vec2 gy){
for(int i=0;i<${BENT};i++){
if(i>=uCount)break;
vec4 b=uBox[i];
vec2 l=(s-b.xy)/b.zw;
if(abs(l.x)<1.&&abs(l.y)<1.){
float n=uLook[i].y;
vec2 cell=vec2(mod(n,uCols),floor(n/uCols))*(uCell+${GUTTER * 2}.)+${GUTTER}.;
vec2 k=uCell/(2.*b.zw)/uAtlas;
return textureGrad(uPictures,(cell+(l*.5+.5)*uCell)/uAtlas,gx*k,gy*k)*uLook[i].x;}}
return vec4(0.);}
void main(){
vec2 at=uOrigin+vec2(gl_FragCoord.x,uCanvas-gl_FragCoord.y)/uRatio;
float left=at.x,right=uWindow.x-at.x,mid=uWindow.y*.5;
float yn=clamp((at.y-mid)/(mid*1.3),-1.,1.);
float push=uPush*(1.+uBow*(1.-yn*yn))*(fall(left,uReach)-fall(right,uReach));
float swell=1.+uSwell*(fall(left,uSwellReach)+fall(right,uSwellReach));
vec2 s=vec2(at.x+push,mid+(at.y-mid)/swell);
vec2 gx=dFdx(s),gy=dFdy(s);
vec4 c=slide(s,gx,gy);
if(uSplit>0.){
// (Each colour from its own place: red pushed further, blue less. Only where there is a slide
// at the point itself, and as solid as it is there: a colour that finds no slide at its own
// place keeps the point's, so no patch of one colour lies on the page beside a slide.)
vec4 r=slide(s+vec2(push*uSplit,0.),gx,gy),b=slide(s-vec2(push*uSplit,0.),gx,gy);
if(c.a>0.)c=vec4(r.a>0.?r.r/r.a*c.a:c.r,c.g,b.a>0.?b.b/b.a*c.a:c.b,c.a);}
// Past where the bend ends the glass hands over to the page: the slides come in under it (a mask,
// m) and the glass goes out by as much as keeps the two together exactly as solid as a slide is.
float m=clamp((min(left,right)-uDepth)/max(uMeet-uDepth,1.),0.,1.);
c*=(1.-m)/max(1.-c.a*m,1e-4);
o=c;}`

type Bent = { x: number; y: number; w: number; h: number; scale: number; opacity: number }

/**
 * The glass on the window's two ends: the slides' pictures, and a canvas over each end that
 * draws them bent. `draw` is called with where the slides are, in the frame they are written.
 */
function createBend(frame: HTMLElement, viewport: HTMLElement, canvases: HTMLCanvasElement[], tuned: () => typeof CAROUSEL.bend) {
  const sheet = document.createElement('canvas')
  const pen = sheet.getContext('2d')
  const sides = canvases.map((canvas) => {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
    if (!gl) return null
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, BEND_VERTEX],
      [gl.FRAGMENT_SHADER, BEND_FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(program, 0, 'p')
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const at = (name: string) => gl.getUniformLocation(program, name)
    return { canvas, gl, at, version: -1 }
  })
  if (!pen || sides.some((side) => !side)) return null

  let ratio = 1
  let cell = { w: 0, h: 0 }
  let cols = 1
  let version = 0
  let stale = true
  let depth = 0
  let room2 = 0
  let ready = false

  /** Every slide's picture, side by side on one sheet, each at the size it has in the middle. */
  const picture = (items: HTMLElement[]) => {
    const first = items[0].getBoundingClientRect()
    ratio = Math.min(2, window.devicePixelRatio || 1)
    cell = { w: Math.ceil(first.width * ratio), h: Math.ceil(first.height * ratio) }
    if (!cell.w || !cell.h) return false
    cols = Math.max(1, Math.min(items.length, Math.floor(4096 / (cell.w + GUTTER * 2))))
    sheet.width = cols * (cell.w + GUTTER * 2)
    sheet.height = Math.ceil(items.length / cols) * (cell.h + GUTTER * 2)
    items.forEach((item, i) => {
      const face = item.firstElementChild as HTMLElement | null
      // (As it is in the middle: whole and at full strength. Put back before anything is painted.)
      const was = face ? [face.style.scale, face.style.opacity] : null
      if (face) [face.style.scale, face.style.opacity] = ['1', '1']
      const x = (i % cols) * (cell.w + GUTTER * 2) + GUTTER
      const y = Math.floor(i / cols) * (cell.h + GUTTER * 2) + GUTTER
      pen.save()
      pen.setTransform(1, 0, 0, 1, 0, 0)
      pen.beginPath()
      pen.rect(x, y, cell.w, cell.h)
      pen.clip()
      pen.setTransform(ratio, 0, 0, ratio, x, y)
      drawDom(pen, item, { origin: item.getBoundingClientRect(), onStale: () => (stale = true) })
      pen.restore()
      if (face && was) [face.style.scale, face.style.opacity] = was
    })
    version++
    stale = false
    return true
  }

  return {
    /** What the slides show may have changed: picture them again at the next draw. */
    retake: () => (stale = true),
    draw(items: HTMLElement[], slides: Bent[]) {
      if (!items.length || items.length > BENT) return false
      const box = viewport.getBoundingClientRect()
      const outer = frame.getBoundingClientRect()
      const slide = slides[0]
      if (!box.width || !slide?.w) return false
      if (stale && !picture(items)) return false
      // How deep the glass is: as deep as the bend asks, but never over the slide in the middle.
      const { push, reach, swell, swellReach, bow, depth: reaches, split } = tuned()
      const full = Math.max(1, reach * reaches * slide.w)
      const room = Math.max(0, Math.floor((box.width - slide.w) / 2))
      const now = Math.min(Math.round(full), room)
      if (now < 8) return false
      // The bend ends before the glass does: over the rest (MEET) the glass fades into the slides
      // themselves, which are the same picture there, so no line shows where one takes over.
      const bent = Math.round(now * (1 - MEET))
      const by = bent / full
      // A slide is at most `swell` taller at the edge: that much room above and below the window.
      // (And never less than a blur over the glass spreads.)
      const pad = Math.max(16, Math.ceil((box.height * swell) / 2) + 2)
      if (now !== depth || pad !== room2 || !ready) {
        depth = now
        room2 = pad
        frame.style.setProperty('--glass-carousel-bend', `${bent}px`)
        frame.style.setProperty('--glass-carousel-meet', `${now}px`)
        frame.style.setProperty('--glass-carousel-pad', `${pad}px`)
      }
      sides.forEach((side, n) => {
        if (!side) return
        const { canvas, gl, at } = side
        const w = Math.round(now * ratio)
        const h = Math.round((box.height + pad * 2) * ratio)
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
          canvas.style.width = `${w / ratio}px`
          canvas.style.height = `${h / ratio}px`
          gl.viewport(0, 0, w, h)
        }
        const x = n === 0 ? 0 : box.width - now
        canvas.style.left = `${box.left - outer.left + x}px`
        canvas.style.top = `${box.top - outer.top - pad}px`
        if (side.version !== version) {
          side.version = version
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
          gl.generateMipmap(gl.TEXTURE_2D)
        }
        gl.uniform2f(at('uOrigin'), x, -pad)
        gl.uniform2f(at('uWindow'), box.width, box.height)
        gl.uniform2f(at('uAtlas'), sheet.width, sheet.height)
        gl.uniform2f(at('uCell'), cell.w, cell.h)
        gl.uniform1f(at('uRatio'), ratio)
        gl.uniform1f(at('uCanvas'), h)
        gl.uniform1f(at('uDepth'), bent)
        gl.uniform1f(at('uMeet'), now)
        gl.uniform1f(at('uPush'), push * slide.w * by)
        gl.uniform1f(at('uReach'), reach * slide.w * by)
        gl.uniform1f(at('uSwell'), swell)
        gl.uniform1f(at('uSwellReach'), swellReach * slide.w * by)
        gl.uniform1f(at('uBow'), bow)
        gl.uniform1f(at('uSplit'), split)
        gl.uniform1f(at('uCols'), cols)
        gl.uniform1i(at('uCount'), slides.length)
        gl.uniform4fv(at('uBox'), slides.flatMap((b) => [b.x + b.w / 2 - box.left, b.y + b.h / 2 - box.top, (b.w * b.scale) / 2, (b.h * b.scale) / 2]))
        gl.uniform2fv(at('uLook'), slides.flatMap((b, i) => [b.opacity, i]))
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      })
      if (!ready) {
        ready = true
        frame.setAttribute('data-glass-carousel-bent', '')
      }
      return true
    },
    remove() {
      frame.removeAttribute('data-glass-carousel-bent')
      for (const side of sides) side?.gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

export function GlassCarouselSlides({ children, className = '', contentClassName = '', fade = true, bend = false, ...rest }: GlassCarouselSlidesProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLCanvasElement>(null)
  const endRef = useRef<HTMLCanvasElement>(null)
  // The glass's numbers as they are now, read at every draw; a change of them draws again.
  const tuned = useRef(CAROUSEL.bend)
  tuned.current = typeof bend === 'object' ? { ...CAROUSEL.bend, ...bend } : CAROUSEL.bend
  const redraw = useRef<(() => void) | null>(null)
  const numbers = JSON.stringify(tuned.current)
  useEffect(() => redraw.current?.(), [numbers])
  const bent = !!bend
  const { controller } = useContext(Shared)

  useEffect(() => {
    const viewport = viewportRef.current
    const content = contentRef.current
    const root = viewport?.closest<HTMLElement>('[data-glass-carousel]')
    if (!viewport || !content || !root) return
    let frame = 0
    let until = 0
    let down: { x: number; y: number } | null = null
    const glass = bent && frameRef.current && startRef.current && endRef.current ? createBend(frameRef.current, viewport, [startRef.current, endRef.current], () => tuned.current) : null

    const slides = () => Array.from(content.querySelectorAll<HTMLElement>(':scope > [data-glass-carousel-item]'))

    // Where every slide is, in steps from the middle of the window (0: in the middle, 1: one
    // slide on), read from the screen: a scroll, a spring, a drag past the end and a loop's
    // slides taking turns all show there. Everything is read first, then written.
    const place = () => {
      const items = slides()
      if (!items.length) return
      const box = viewport.getBoundingClientRect()
      if (!box.width) return
      const middle = box.left + box.width / 2
      const gap = parseFloat(getComputedStyle(content).columnGap) || 0
      const boxes = items.map((item) => item.getBoundingClientRect())
      const bent = boxes.map((r): Bent => {
        const far = Math.min(1, Math.abs((r.left + r.width / 2 - middle) / (r.width + gap || 1)))
        return { x: r.left, y: r.top, w: r.width, h: r.height, scale: 1 - (1 - CAROUSEL.scale) * far, opacity: 1 - (1 - CAROUSEL.dim) * far }
      })
      items.forEach((item, i) => {
        const face = item.firstElementChild as HTMLElement | null
        if (!face) return
        face.style.scale = bent[i].scale.toFixed(4)
        face.style.opacity = bent[i].opacity.toFixed(4)
      })
      // The glass on the ends draws the same slides, at the same places, in this same frame.
      glass?.draw(items, bent)
    }
    const step = () => {
      place()
      frame = performance.now() < until ? requestAnimationFrame(step) : 0
    }
    /** The slides moved, or may be about to: read them for a while. */
    const touch = () => {
      until = performance.now() + CAROUSEL.watch
      if (!frame) frame = requestAnimationFrame(step)
    }

    // A tap on a neighbour brings it to the middle. (It is inert there, so the tap lands on the row.)
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY }
      touch()
    }
    const onMove = (e: PointerEvent) => {
      if (e.buttons) touch()
    }
    const onClick = (e: MouseEvent) => {
      const from = down
      down = null
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > CAROUSEL.slop) return
      const hit = slides().findIndex((item) => {
        const r = item.getBoundingClientRect()
        return e.clientX >= r.left && e.clientX <= r.right
      })
      if (hit >= 0 && hit + 1 !== controller.getPage()) controller.setPage(hit + 1)
    }
    viewport.addEventListener('scroll', touch, { passive: true })
    viewport.addEventListener('pointerdown', onDown, { passive: true })
    viewport.addEventListener('pointermove', onMove, { passive: true })
    viewport.addEventListener('click', onClick)
    window.addEventListener('pointerup', touch, { passive: true })
    // What UI SDK moves by itself (a spring to a slide, a mouse drag, the row pulled past an end,
    // with no scroll) is read at once, in the frame it is written: a frame of our own may run
    // before its, and the slides would be a frame behind the row. It notes every move on the
    // carousel (--carousel-progress) and a pull on the row (translate).
    const moved = new MutationObserver(() => {
      place()
      touch()
    })
    moved.observe(root, { attributes: true, attributeFilter: ['style'] })
    moved.observe(content, { attributes: true, attributeFilter: ['style'] })
    // Slides that come and go.
    const grown = new MutationObserver(() => {
      glass?.retake()
      touch()
    })
    grown.observe(root, { childList: true, subtree: true })
    const sized = new ResizeObserver(() => {
      glass?.retake()
      touch()
    })
    sized.observe(viewport)
    // What a slide shows is pictured for the glass: again when its text changes, when the theme
    // does (a class on the page) and once the fonts are in.
    const written = new MutationObserver(() => {
      glass?.retake()
      touch()
    })
    if (glass) {
      written.observe(content, { characterData: true, subtree: true })
      written.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
      document.fonts?.ready.then(() => {
        glass.retake()
        touch()
      })
    }
    place()
    touch()
    redraw.current = () => {
      place()
      touch()
    }

    return () => {
      redraw.current = null
      cancelAnimationFrame(frame)
      viewport.removeEventListener('scroll', touch)
      viewport.removeEventListener('pointerdown', onDown)
      viewport.removeEventListener('pointermove', onMove)
      viewport.removeEventListener('click', onClick)
      window.removeEventListener('pointerup', touch)
      moved.disconnect()
      grown.disconnect()
      sized.disconnect()
      written.disconnect()
      glass?.remove()
    }
  }, [controller, bent])

  // (The blur is inside what the mask fades: the blurred picture fades with the slides, and no edge of it shows.
  // A blur spreads what it blurs: the frame is taller than the window by the room between it and the controls,
  // above and below, so the spread is not cut off along the slides' top and bottom. That room takes no pointer.)
  // With `bend` the window is cut where the glass begins once the glass has drawn, and the
  // glass's canvases lie over the ends, under the blur: the bent slides go out of focus and fade
  // as the plain ones do. A slide is taller under the glass, so the room above and below is as
  // much as the glass asks (--glass-carousel-pad, written with the glass).
  const room = bent ? 'var(--glass-carousel-pad, 1rem)' : '1rem'
  return (
    <div
      ref={frameRef}
      data-glass-carousel-frame=""
      className={`relative min-w-0 ${fade ? 'pointer-events-none' : ''}`}
      style={fade ? { maskImage: FADE, WebkitMaskImage: FADE, marginBlock: `calc(${room} * -1)`, paddingBlock: room } : undefined}
    >
      <CarouselViewport
        ref={viewportRef}
        data-glass-carousel-window={bent ? '' : undefined}
        className={`pointer-events-auto relative min-w-0 cursor-grab rounded-[20px] [scrollbar-width:none] data-dragging:cursor-grabbing [&::-webkit-scrollbar]:hidden ${className}`}
        {...rest}
      >
        <CarouselContent ref={contentRef} className={`flex w-max gap-4 select-none ${ROOM} ${contentClassName}`}>
          {children}
        </CarouselContent>
      </CarouselViewport>
      {bent && <canvas ref={startRef} aria-hidden data-glass-carousel-glass="" className="pointer-events-none absolute" />}
      {bent && <canvas ref={endRef} aria-hidden data-glass-carousel-glass="" className="pointer-events-none absolute" />}
      {fade && <Blur side="left" />}
      {fade && <Blur side="right" />}
    </div>
  )
}

/** One slide. What it shows is its children, held in the one face that shrinks and dims. */
export function GlassCarouselItem({ children, className = '', ...rest }: GlassCarouselItemProps) {
  return (
    <CarouselItem data-glass-carousel-item="" className={`min-w-0 shrink-0 grow-0 basis-(--glass-carousel-slide) ${className}`} {...rest}>
      {(state) => (
        <div data-glass-carousel-face="" className="size-full">
          {typeof children === 'function' ? children(state) : children}
        </div>
      )}
    </CarouselItem>
  )
}

// ── Controls ────────────────────────────────────────────────────────────────

/** The row under the slides, as wide as the slide in the middle: play, the dots, and previous and next at its end. */
export function GlassCarouselControls({ children, className = '', ...rest }: GlassCarouselControlsProps) {
  const { rotates } = useContext(Shared)
  return (
    <div data-glass-carousel-controls="" className={`flex min-w-0 items-center gap-2 ${ROOM} @max-[340px]:gap-1 @max-[340px]:px-[max(0px,calc((100cqw-var(--glass-carousel-slide))/2-8px))] ${className}`} {...rest}>
      {children ?? (
        <>
          {rotates && <GlassCarouselPlay />}
          <GlassCarouselIndicators />
          <span className="ms-auto flex shrink-0 gap-2 @max-[340px]:gap-1">
            <GlassCarouselPrevious />
            <GlassCarouselNext />
          </span>
        </>
      )}
    </div>
  )
}

// The pill's look before its glass draws (the first paint, and for good without WebGL2): GlassButton's own.
const PILL =
  'border border-black/10 bg-white/60 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'

/**
 * The pill of dots, one for each slide: a tablist with one tab stop, arrows between the dots, Home
 * and End for the ends. The pill is the glass of the buttons beside it, as a surface: it does not
 * swell, and a dot pressed in it lights the glass around it. The dots take the glass's own tone.
 */
export function GlassCarouselIndicators({ className = '', material = 'clear', tint, count, label = (slide) => `Slide ${slide}`, ...rest }: GlassCarouselIndicatorsProps) {
  return (
    <CarouselIndicatorGroup data-glass-host="" className={`flex h-12 shrink-0 items-center rounded-full px-3 @max-[420px]:h-8 @max-[420px]:px-2 @max-[340px]:px-1.5 ${material === 'clear' ? PILL : ''} ${className}`} {...rest}>
      {(state) => (
        <>
          {/* The glass layer must be the host's first child. */}
          <GlassLayer material={material} tint={tint} swell={false} />
          {Array.from({ length: state.pageCount ?? count ?? 0 }, (_, i) => (
            <CarouselIndicator
              key={i}
              page={i + 1}
              aria-label={label(i + 1)}
              data-glass-carousel-dot=""
              data-glass-item=""
              className="group/glass-carousel-dot grid h-12 shrink-0 cursor-pointer place-items-center rounded-full px-2 outline-none @max-[420px]:h-8 @max-[420px]:px-1.5 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-inset @max-[340px]:px-1"
            >
              <span aria-hidden className="relative block h-2 overflow-hidden rounded-full @max-[420px]:h-1.5 bg-current/35 group-hover/glass-carousel-dot:bg-current/60">
                <span data-glass-carousel-fill="" className="absolute inset-0 rounded-[inherit] bg-current" />
              </span>
            </CarouselIndicator>
          ))}
        </>
      )}
    </CarouselIndicatorGroup>
  )
}

/** A control: the kit's GlassButton, `lg`, as a 48 px disc (32 px in a carousel under 420 px wide, where the row would not fit). */
const DISC = 'size-12! px-0! @max-[420px]:size-8! @max-[420px]:[&_svg]:size-3.5 [-webkit-tap-highlight-color:transparent]'

const icon = (path: string, size: number, filled = false) => (
  <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ width: size, height: size }} className="pointer-events-none">
    <path d={path} />
  </svg>
)

/** Starts and stops the carousel turning by itself. Its icon changes as every glass button's does (GlassSwap). */
export function GlassCarouselPlay({ className = '', material, tint, labels = { play: 'Start slide rotation', pause: 'Pause slide rotation' }, ...rest }: GlassCarouselPlayProps) {
  return (
    <CarouselPlayToggle
      {...rest}
      render={(props, state) => (
        <GlassButton {...props} size="lg" pull={false} material={material} tint={tint} aria-label={state.playing ? labels.pause : labels.play} className={`${DISC} ${className}`}>
          {state.playing ? icon('M7 5v14M17 5v14', 15, true) : icon('M6 3l14 9-14 9z', 15, true)}
        </GlassButton>
      )}
    />
  )
}

/** Shows the slide before. At the first one it stays focusable and does nothing, unless the carousel loops. `children` replaces the icon. */
export function GlassCarouselPrevious({ children, className = '', material, tint, ...rest }: GlassCarouselStepProps) {
  return (
    <CarouselPrevious
      aria-label="Previous slide"
      {...rest}
      render={(props) => (
        <GlassButton {...props} size="lg" pull={false} material={material} tint={tint} className={`${DISC} ${className}`}>
          {children ?? <span className="inline-flex rtl:-scale-x-100">{icon('m15 18-6-6 6-6', 18)}</span>}
        </GlassButton>
      )}
    />
  )
}

/** Shows the slide after. At the last one it stays focusable and does nothing, unless the carousel loops. `children` replaces the icon. */
export function GlassCarouselNext({ children, className = '', material, tint, ...rest }: GlassCarouselStepProps) {
  return (
    <CarouselNext
      aria-label="Next slide"
      {...rest}
      render={(props) => (
        <GlassButton {...props} size="lg" pull={false} material={material} tint={tint} className={`${DISC} ${className}`}>
          {children ?? <span className="inline-flex rtl:-scale-x-100">{icon('m9 18 6-6-6-6', 18)}</span>}
        </GlassButton>
      )}
    />
  )
}

export default GlassCarousel
