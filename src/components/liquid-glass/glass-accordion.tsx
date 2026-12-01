'use client'

// GlassAccordion — a stack of glass tiles that part to let one open. Closed, the tiles lie
// against each other as one block. Open one and it steps 10 px away from its neighbours, all
// four of its corners round, the corners that face it round with them, and its height springs
// open a little past its size, then settles; closing, it sinks a little under its rest height
// and comes back. The answer does not bounce: it clears from a 2 px blur as it fades in.
//
//   <GlassAccordion defaultValue={['shipping']}>
//     <GlassAccordionItem value="shipping">
//       <GlassAccordionTrigger>How long does shipping take?</GlassAccordionTrigger>
//       <GlassAccordionContent>Two to four working days.</GlassAccordionContent>
//     </GlassAccordionItem>
//     <GlassAccordionItem value="returns">…</GlassAccordionItem>
//   </GlassAccordion>
//
// One item is open at a time unless `multiple` is set; `collapsible={false}` keeps one open.
// `bounce={false}` lets the height settle without going past its size. The tiles wear the glass
// of everything that opens over the page (Dialog's pane): they frost and bend the page behind
// them, so put the accordion over something. The items must be the accordion's own children.
// UI SDK owns the behaviour (the open items, the keyboard, headings, ARIA, find in page); the
// kit's engine owns the material. Needs @ui-sdk/core and @ui-sdk/react.
// Without WebGL2 the tiles are plain frosted panels. COPY VERBATIM. MIT — https://github.com/bilalgursen/liquid-glass

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/react/accordion'
import { createContext, useContext, useEffect, useMemo, useRef, type ComponentProps, type CSSProperties, type ReactNode } from 'react'

import { GlassLayer, type GlassOptics } from './glass-layer'

export { createAccordionController } from '@ui-sdk/react/accordion'

export type GlassAccordionProps = {
  children?: ReactNode
  className?: string
  /** Whether the height goes a little past its size before it settles (default true). `false`: it settles without a bounce. */
  bounce?: boolean
  /** The tiles' glass: how much tint covers the page (0–1, default 0.6: white on a light page, black on a dark one). */
  tint?: number
  /** The tiles' glass: how much the page is frosted, in px like CSS `blur()` (default 10.25). */
  blur?: number
  /** Fine-tuning of the glass: tint colour, the rim line, frost mix, bend. Merged over the tiles' own. */
  optics?: GlassOptics
} & Omit<ComponentProps<typeof Accordion>, 'children' | 'className' | 'render'>

export type GlassAccordionItemProps = { children?: ReactNode; className?: string } & Omit<ComponentProps<typeof AccordionItem>, 'children' | 'className' | 'render'>

export type GlassAccordionTriggerProps = { children?: ReactNode; className?: string } & Omit<ComponentProps<typeof AccordionTrigger>, 'children' | 'className' | 'render'>

export type GlassAccordionContentProps = { children?: ReactNode; className?: string } & Omit<ComponentProps<typeof AccordionPanel>, 'children' | 'className' | 'render'>

/**
 * The motion, measured on Skiper UI's "Bouncy accordion" (skiper-ui.com/v1/skiper103) from a
 * 16 ms recording of its DOM. The height is a spring of stiffness 300 and damping 20 on a mass
 * of 1 (zeta 0.58): it goes 11% past its size about 240 ms in and has settled by 650 ms, and
 * closing it sinks as far under nothing and comes back. Without the bounce the same spring is
 * critically damped (2√300 ≈ 35). The space around the open tile and the corners run on the
 * same spring.
 */
const STIFFNESS = 300
const DAMPING = { bounce: 20, flat: 35 }
/** How far the open tile steps away from its neighbours, and how round a tile's free corners are (px). Both are in TILE too. */
const GAP = 10
const CORNER = 18

/**
 * The tiles' own glass: that of every surface that opens over the page (Dialog's pane and
 * GlassPopup's surfaces have the same values). Card's saturation under a 60% tint (white, or
 * black on a dark page), a 10.25 px frost that lets 11% of the sharp page through and is a
 * little heavier at the rim, a bend that stays close to the edge, and a 0.3 px line: black at
 * 8% on light glass, white at 79% on dark. No light of its own: a tile is a surface.
 */
const TINT = 0.6
const BLUR = 10.25
const OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0.08,
  borderWidth: 0.3,
  frostMix: 0.89,
  frostEdge: 1.15,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}
const DARK = { tintColor: '#000000', borderColor: '#ffffff', borderAlpha: 0.79 }
/**
 * The tiles travel over a page that stays where it is. Each takes its picture of that page this
 * many px wider than itself and reads from it while it moves, instead of picturing the page
 * again on every frame of the spring; a tile that goes further takes one more. The other tiles
 * are left out of the picture: they lie beside it, not behind it, and they move too.
 */
const SLACK = 128
const TILES = '[data-glass-accordion-item]'

/**
 * A tile at rest, in CSS, so the first paint is right before any script runs. Alone at an end of
 * the block its outer corners are round; open, all four are, it keeps 10 px to each side, and
 * the tile above and the tile below round the corners that face it. Two closed tiles overlap by
 * 1 px, so their lines do not double. (The spring writes the same values inline while it moves,
 * and lets go once it rests.)
 */
// (One literal: Tailwind reads class names from the source as they are written.)
const TILE =
  'px-6 rounded-none first:rounded-t-[18px] last:rounded-b-[18px] data-[open]:my-[10px] data-[open]:rounded-[18px] [[data-open]+&]:rounded-t-[18px] has-[+[data-open]]:rounded-b-[18px] [[data-closed]+&]:data-[closed]:-mt-px'
// The look before the glass draws (first paint, and the permanent look without WebGL2).
// Text follows the glass's own tone once it draws, so it reads on any backdrop.
const FALLBACK =
  'border border-black/8 bg-white/(--glass-accordion-tint) text-neutral-900 backdrop-blur-(--glass-accordion-blur) backdrop-saturate-150 dark:border-white/8 dark:bg-black/(--glass-accordion-tint) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'
/** The answer clears as it comes: 0.3 s, from a 2 px blur and nothing to sharp, and back as it goes. */
const ANSWER =
  'transition-[opacity,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[closed]/panel:opacity-0 group-data-[closed]/panel:blur-[2px] group-data-[starting-style]/panel:opacity-0 group-data-[starting-style]/panel:blur-[2px] motion-reduce:blur-none! motion-reduce:transition-none'

type Glass = { tint: number; blur: number; optics: GlassOptics; look: CSSProperties }

const GlassContext = createContext<Glass | null>(null)

// ── The springs ──

type Spring = { x: number; v: number; to: number }
type Tile = {
  /** The panel's height in px: under 0 it is the space the tile gives up below. */
  height: Spring
  /** Open and settled: the height is the content's own (`auto`). */
  settled: boolean
  marginTop: Spring
  marginBottom: Spring
  top: Spring
  bottom: Spring
}

const spring = (x: number): Spring => ({ x, v: 0, to: x })

/** One step of a spring on a mass of 1, in slices of a quarter of a millisecond at most (coarser ones lose some of the bounce). Returns whether it still moves. */
function step(s: Spring, damping: number, dt: number) {
  if (s.x === s.to && s.v === 0) return false
  const slices = Math.max(1, Math.ceil(dt / 0.00025))
  const h = dt / slices
  for (let i = 0; i < slices; i++) {
    s.v += (-STIFFNESS * (s.x - s.to) - damping * s.v) * h
    s.x += s.v * h
  }
  if (Math.abs(s.x - s.to) < 0.05 && Math.abs(s.v) < 0.5) {
    s.x = s.to
    s.v = 0
    return false
  }
  return true
}

const px = (value: number) => `${value.toFixed(2)}px`

/**
 * Drives the tiles of one accordion: reads which are open from the DOM whenever that changes,
 * aims each tile's springs at its new rest, and writes height, space and corners every frame
 * until they rest. Returns the cleanup.
 */
function bindTiles(root: HTMLElement, damping: () => number) {
  const tiles = new WeakMap<HTMLElement, Tile>()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let last = 0

  const hostsOf = () => ([...root.children] as HTMLElement[]).filter((el) => el.hasAttribute('data-glass-accordion-item'))
  const panelOf = (host: HTMLElement) => ([...host.children] as HTMLElement[]).find((el) => el.hasAttribute('data-glass-accordion-panel'))

  /** Writes a tile as its springs have it. A tile at rest gives its space and corners back to CSS. */
  const write = (host: HTMLElement, tile: Tile, moving: boolean) => {
    const style = host.style
    const edges = tile.marginTop.x !== tile.marginTop.to || tile.marginBottom.x !== tile.marginBottom.to || tile.top.x !== tile.top.to || tile.bottom.x !== tile.bottom.to
    if (edges) {
      const top = px(Math.max(0, tile.top.x))
      const bottom = px(Math.max(0, tile.bottom.x))
      style.marginTop = px(tile.marginTop.x)
      style.marginBottom = px(tile.marginBottom.x)
      style.borderTopLeftRadius = style.borderTopRightRadius = top
      style.borderBottomLeftRadius = style.borderBottomRightRadius = bottom
    } else {
      style.marginTop = style.marginBottom = style.borderTopLeftRadius = style.borderTopRightRadius = style.borderBottomLeftRadius = style.borderBottomRightRadius = ''
    }
    const panel = panelOf(host)
    if (panel) {
      // A height cannot go under nothing: what is left over pulls the tile's own end up instead.
      panel.style.height = tile.settled ? '' : px(Math.max(0, tile.height.x))
      panel.style.marginBottom = tile.settled || tile.height.x >= 0 ? '' : px(tile.height.x)
    }
    // The glass follows its tile: its size, its corners, and where it now is on the page.
    if (moving) host.dispatchEvent(new Event('glass-measure'))
  }

  const tick = (now: number) => {
    const dt = Math.min(0.064, Math.max(0, (now - last) / 1000))
    last = now
    const c = damping()
    let moving = false
    for (const host of hostsOf()) {
      const tile = tiles.get(host)
      if (!tile) continue
      const height = step(tile.height, c, dt)
      const edges = [tile.marginTop, tile.marginBottom, tile.top, tile.bottom].map((s) => step(s, c, dt)).some(Boolean)
      // Open and at rest: the content keeps its own height from here (it may wrap, or grow).
      if (!height && tile.height.to > 0) tile.settled = true
      write(host, tile, true)
      moving ||= height || edges
    }
    frame = moving ? requestAnimationFrame(tick) : 0
  }

  /** Aims every tile at its rest for what is open now. `still`: go there at once. */
  const aim = (still: boolean) => {
    const hosts = hostsOf()
    const open = hosts.map((host) => host.hasAttribute('data-open'))
    let moving = false
    hosts.forEach((host, i) => {
      const above = i > 0 && open[i - 1]
      const below = i < hosts.length - 1 && open[i + 1]
      const rest = {
        marginTop: open[i] ? GAP : i === 0 || above ? 0 : -1,
        marginBottom: open[i] ? GAP : 0,
        top: open[i] || i === 0 || above ? CORNER : 0,
        bottom: open[i] || i === hosts.length - 1 || below ? CORNER : 0,
      }
      const panel = panelOf(host)
      let tile = tiles.get(host)
      if (!tile) {
        // A tile met for the first time is where it rests: nothing plays as the page loads.
        tile = { height: spring(0), settled: open[i], marginTop: spring(rest.marginTop), marginBottom: spring(rest.marginBottom), top: spring(rest.top), bottom: spring(rest.bottom) }
        tiles.set(host, tile)
        return
      }
      tile.marginTop.to = rest.marginTop
      tile.marginBottom.to = rest.marginBottom
      tile.top.to = rest.top
      tile.bottom.to = rest.bottom
      if (open[i]) {
        // Up to the content's height, from wherever the panel is. (An open tile at rest keeps its own.)
        if (!tile.settled) tile.height.to = (panel?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
      } else {
        // A tile at rest comes down from the height it has; one caught half way turns where it is.
        if (tile.settled) {
          tile.height.x = panel?.offsetHeight ?? 0
          tile.height.v = 0
          tile.settled = false
        }
        tile.height.to = 0
      }
      const springs = [tile.height, tile.marginTop, tile.marginBottom, tile.top, tile.bottom]
      if (still || reduced.matches) {
        for (const s of springs) {
          s.x = s.to
          s.v = 0
        }
        if (open[i]) tile.settled = true
      }
      const turned = springs.some((s) => s.x !== s.to || s.v !== 0)
      // Before the next paint: an opening panel starts from the height it has, not from its own.
      write(host, tile, true)
      moving ||= turned
    })
    if (moving && !frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  aim(true)
  // What is open is written on the items (`data-open`); a panel comes into the page as it opens.
  const observer = new MutationObserver((records) => {
    if (records.some((record) => record.type === 'attributes' || [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof HTMLElement && (node.hasAttribute('data-glass-accordion-item') || node.hasAttribute('data-glass-accordion-panel'))))) aim(false)
  })
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-open'] })
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}

// ── The parts ──

export function GlassAccordion({ children, className = '', bounce = true, tint = TINT, blur = BLUR, optics, ...options }: GlassAccordionProps) {
  const root = useRef<HTMLDivElement>(null)
  const damping = useRef(DAMPING.bounce)
  damping.current = bounce ? DAMPING.bounce : DAMPING.flat
  useEffect(() => (root.current ? bindTiles(root.current, () => damping.current) : undefined), [])
  // Yours over the tiles' own; a line colour or opacity of yours applies to dark glass too.
  const glass = useMemo<Glass>(
    () => ({
      tint,
      blur,
      optics: {
        ...OPTICS,
        ...optics,
        dark: { ...DARK, tint, ...(optics?.borderColor ? { borderColor: optics.borderColor } : null), ...(optics?.borderAlpha !== undefined ? { borderAlpha: optics.borderAlpha } : null), ...optics?.dark },
      },
      look: { '--glass-accordion-tint': `${Math.min(1, Math.max(0, tint)) * 100}%`, '--glass-accordion-blur': `${Math.max(0, blur)}px` } as CSSProperties,
    }),
    [tint, blur, optics],
  )
  return (
    <GlassContext.Provider value={glass}>
      <Accordion ref={root} className={`flex w-full flex-col ${className}`} {...options}>
        {children}
      </Accordion>
    </GlassContext.Provider>
  )
}

/** One tile: a trigger and the content it opens. `value` names it in the accordion's `value`. */
export function GlassAccordionItem({ children, className = '', style, ...rest }: GlassAccordionItemProps) {
  const glass = useContext(GlassContext)
  return (
    <AccordionItem data-glass-host="" data-glass-accordion-item="" className={`${TILE} ${FALLBACK} ${className}`} style={{ ...glass?.look, ...(style as CSSProperties) }} {...rest}>
      {/* The glass layer must be the host's first child. */}
      <GlassLayer material="clear" tint={glass?.tint ?? TINT} blur={glass?.blur ?? BLUR} swell={false} slack={SLACK} except={TILES} optics={glass?.optics ?? OPTICS} />
      {/* A slight shadow, under the glass: an outer box-shadow never paints inside its own box. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[0_1px_2px_rgb(0_0_0/0.05)]" style={{ zIndex: -2 }} />
      {children}
    </AccordionItem>
  )
}

/** The question: a button in a heading (an `h3`) that opens and closes its tile. Its arrow turns over. */
export function GlassAccordionTrigger({ children, className = '', ...rest }: GlassAccordionTriggerProps) {
  return (
    <AccordionHeader className="flex">
      <AccordionTrigger
        className={`group/trigger flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-lg py-2.5 text-left text-base font-semibold outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF] data-[disabled]:cursor-not-allowed data-[disabled]:no-underline data-[disabled]:opacity-40 ${className}`}
        {...rest}
      >
        {children}
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none mt-1 size-4 shrink-0 opacity-60 transition-transform duration-200 group-aria-expanded/trigger:rotate-180 motion-reduce:transition-none"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </AccordionTrigger>
    </AccordionHeader>
  )
}

/**
 * The answer. It leaves the page while closed; `keepMounted` keeps it, hidden, and
 * `hiddenUntilFound` lets find in page open it (both can be set on the accordion for all).
 */
export function GlassAccordionContent({ children, className = '', ...rest }: GlassAccordionContentProps) {
  return (
    // (It stays to be seen until the spring has closed it: 0.7 s covers the bounce.)
    <AccordionPanel data-glass-accordion-panel="" className="group/panel overflow-hidden transition-[visibility] duration-700 data-[closed]:not-[[hidden=until-found]]:invisible motion-reduce:transition-none" {...rest}>
      <div className={`pb-2.5 text-base leading-relaxed text-current/70 ${ANSWER} ${className}`}>{children}</div>
    </AccordionPanel>
  )
}

export default GlassAccordion
