import { createFileRoute, notFound } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import {
  CAROUSEL,
  GlassCarousel,
  GlassCarouselControls,
  GlassCarouselIndicators,
  GlassCarouselItem,
  GlassCarouselPlay,
  GlassCarouselSlides,
} from '@/components/liquid-glass/glass-carousel'

// Development only (a 404 in production): the glass on the two ends of GlassCarousel (`bend`),
// with and without the blur over it. Nothing in the kit changes here: the sliders reach the
// carousel through `bend`. "Copy values" gives the numbers as `CAROUSEL.bend` has them in
// glass-carousel.tsx, to paste back as the kit's own.
export const Route = createFileRoute('/{-$locale}/carousel-lab')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound()
  },
  head: () => ({ meta: [{ title: 'GlassCarousel lab — Liquid Glass UI' }, { name: 'robots', content: 'noindex' }] }),
  component: CarouselLab,
})

type Values = typeof CAROUSEL.bend
type Key = keyof Values

// The kit's own values (glass-carousel.tsx): CAROUSEL.bend.
const DEFAULTS: Values = { ...CAROUSEL.bend }

const KNOBS: { key: Key; max: number; step: number }[] = [
  // (The kit's values sat at the top of reach, bow, depth and split: each has room above it now.)
  { key: 'push', max: 2, step: 0.005 },
  { key: 'reach', max: 2, step: 0.005 },
  { key: 'swell', max: 1.5, step: 0.005 },
  { key: 'swellReach', max: 2, step: 0.005 },
  { key: 'bow', max: 4, step: 0.01 },
  { key: 'depth', max: 16, step: 0.05 },
  { key: 'split', max: 2, step: 0.005 },
]

const COPY = {
  en: {
    title: 'Carousel: the glass on the ends',
    note: 'Changes apply at once and survive a reload. Lengths are shares of a slide’s width. Drag the row to see a slide pass under the glass.',
    reset: 'Reset',
    copy: 'Copy values',
    copied: 'Copied',
    blur: 'Blur and fade',
    on: 'On',
    off: 'Off',
    size: 'Slide width (px)',
    sizeHint: 'The example’s slideSize: min(72cqw, this)',
    knobs: {
      push: 'Push',
      reach: 'Push reach',
      swell: 'Swell',
      swellReach: 'Swell reach',
      bow: 'Bow',
      depth: 'Depth',
      split: 'Colour split',
    } satisfies Record<Key, string>,
    hints: {
      push: 'How far the edge moves what is under it',
      reach: 'Over what length the push falls off',
      swell: 'How much taller a slide is at the edge',
      swellReach: 'Over what length the swell falls off',
      bow: 'How much stronger the push is along the middle line',
      depth: 'How deep the glass is, in reaches',
      split: 'How far the colours part, as a share of the push',
    } satisfies Record<Key, string>,
    slides: ['Harbour', 'Field notes', 'Atlas', 'Low tide', 'North light', 'Orchard'],
    line: 'No. ',
  },
  tr: {
    title: 'Carousel: uçlardaki cam',
    note: 'Değişiklikler anında uygulanır ve sayfa yenilense de kalır. Uzunluklar bir slaydın genişliğinin payıdır. Bir slaydın camın altından geçişini görmek için satırı sürükle.',
    reset: 'Sıfırla',
    copy: 'Değerleri kopyala',
    copied: 'Kopyalandı',
    blur: 'Bulanıklık ve sönme',
    on: 'Açık',
    off: 'Kapalı',
    size: 'Slayt genişliği (px)',
    sizeHint: 'Örneğin slideSize değeri: min(72cqw, bu)',
    knobs: {
      push: 'İtme',
      reach: 'İtme erimi',
      swell: 'Şişme',
      swellReach: 'Şişme erimi',
      bow: 'Yay',
      depth: 'Derinlik',
      split: 'Renk ayrışımı',
    } satisfies Record<Key, string>,
    hints: {
      push: 'Kenar, altındakini ne kadar kaydırır',
      reach: 'İtme hangi uzunlukta söner',
      swell: 'Slayt kenarda ne kadar uzar',
      swellReach: 'Şişme hangi uzunlukta söner',
      bow: 'İtme orta çizgide ne kadar daha güçlü',
      depth: 'Cam ne kadar derin, erim cinsinden',
      split: 'Renkler ne kadar ayrışır, itmenin payı olarak',
    } satisfies Record<Key, string>,
    slides: ['Liman', 'Saha notları', 'Atlas', 'Cezir', 'Kuzey ışığı', 'Meyve bahçesi'],
    line: 'No. ',
  },
}

// The slide's width in the example on the docs page (glass-carousel-basic.tsx).
const SIZE = 208

// Bumped when the set of values changes, so stale saved ones do not override the kit's.
const STORE = 'glass-carousel-bend-2'

// What the glass bends: flat colour and plain shapes with hard edges, where a split of colours shows.
const FACES = [
  { bg: '#e9e2d6', a: '#ff5a36', b: '#17181a' },
  { bg: '#dfe6ee', a: '#2f6bff', b: '#ffffff' },
  { bg: '#17181a', a: '#ffc233', b: '#ffffff' },
  { bg: '#e6efe4', a: '#30a55a', b: '#17181a' },
  { bg: '#f1dfe3', a: '#c2185b', b: '#ffffff' },
  { bg: '#ffffff', a: '#17181a', b: '#ff5a36' },
]

/** A slider with its number beside it, typed in for a finer step than the drag gives. */
function Knob({ label, hint, value, max, step, onChange }: { label: string; hint?: string; value: number; max: number; step: number; onChange: (v: number) => void }) {
  const set = (raw: string) => {
    const n = Number(raw)
    if (raw !== '' && Number.isFinite(n)) onChange(Math.min(max, Math.max(0, n)))
  }
  return (
    <div className="flex flex-col gap-1" title={hint}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate">{label}</span>
        <input
          type="number"
          aria-label={label}
          min={0}
          max={max}
          step={step}
          value={value}
          onChange={(e) => set(e.target.value)}
          className="w-16 shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 text-right font-mono text-caption tabular-nums"
        />
      </span>
      <input type="range" aria-label={label} min={0} max={max} step={step} value={value} onChange={(e) => set(e.target.value)} className="w-full" />
    </div>
  )
}

function CarouselLab() {
  const { locale } = Route.useRouteContext()
  const t = COPY[locale]
  const [values, setValues] = useState<Values>(DEFAULTS)
  const [fade, setFade] = useState(true)
  const [size, setSize] = useState(SIZE)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // Values survive a reload, so tuning can go on across sessions.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null')
      if (saved) {
        const { slideSize, ...bend } = saved
        setValues((v) => ({ ...v, ...bend }))
        if (typeof slideSize === 'number') setSize(slideSize)
      }
    } catch {
      // Nothing saved, or storage is unavailable: the defaults stand.
    }
    setLoaded(true)
  }, [])
  useEffect(() => {
    if (!loaded) return
    try {
      // (Only a tuning that differs from the kit's is kept: untouched, the lab follows the kit when its values change.)
      if (JSON.stringify(values) === JSON.stringify(DEFAULTS) && size === SIZE) localStorage.removeItem(STORE)
      else localStorage.setItem(STORE, JSON.stringify({ ...values, slideSize: size }))
    } catch {
      // Storage is unavailable: the values still apply for this visit.
    }
  }, [values, size, loaded])

  // Under the name the values have in glass-carousel.tsx, and the slide's width as the example's `slideSize`.
  const text = JSON.stringify({ 'CAROUSEL.bend': values, slideSize: `min(72cqw, ${size}px)` }, null, 2)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // No clipboard access: the values are in the box below, ready to select.
    }
  }

  const choice = (on: boolean) => `press rounded-md px-2 py-1 text-caption ${on ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-accent'}`

  return (
    // (The panel is a column of the page that stays in view, not a box fixed over it: it never lies over the footer.)
    <main className="mx-auto grid min-h-dvh max-w-7xl items-start gap-4 bg-background px-4 pt-24 pb-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        <section className="flex min-h-[34rem] items-center justify-center overflow-hidden rounded-xl bg-stage px-6 py-16">
          <div className="w-full max-w-2xl">
            <GlassCarousel aria-label={t.title} interval={5000} defaultPage={3} slideSize={`min(72cqw, ${size}px)`}>
              <GlassCarouselSlides bend={values} fade={fade}>
                {FACES.map((face, i) => (
                  <GlassCarouselItem key={i} aria-label={t.slides[i]}>
                    <div className="relative aspect-square overflow-hidden rounded-[20px]" style={{ background: face.bg }}>
                      <span className="absolute top-[14%] left-[12%] size-[38%] rounded-full" style={{ background: face.a }} />
                      <span className="absolute right-[10%] bottom-[30%] h-[9%] w-[52%] rounded-full" style={{ background: face.b }} />
                      <span className="absolute right-[10%] bottom-[16%] h-[9%] w-[34%] rounded-full" style={{ background: face.a }} />
                      <span className="absolute top-[12%] right-[12%] text-5xl font-semibold tracking-tight" style={{ color: face.b }}>
                        {i + 1}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between px-1 pt-2 text-[13px]">
                      <span className="font-semibold">{t.slides[i]}</span>
                      <span className="text-muted-foreground">
                        {t.line}
                        {i + 1}
                      </span>
                    </div>
                  </GlassCarouselItem>
                ))}
              </GlassCarouselSlides>
              {/* As on the docs page: play and the dots, in the middle. */}
              <GlassCarouselControls className="justify-center">
                <GlassCarouselPlay />
                <GlassCarouselIndicators />
              </GlassCarouselControls>
            </GlassCarousel>
          </div>
        </section>
      </div>
      <aside
        data-glass-skip=""
        className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-border bg-background p-4 text-ui text-foreground lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-body-sm font-semibold">{t.title}</h2>
          <button type="button" onClick={() => {
              setValues(DEFAULTS)
              setSize(SIZE)
            }} className="press rounded-md px-2 py-1 text-caption text-muted-foreground hover:bg-accent">
            {t.reset}
          </button>
        </div>
        <p className="text-caption text-muted-foreground">{t.note}</p>
        <button type="button" onClick={copy} className="press shrink-0 rounded-md bg-foreground px-3 py-2 text-ui font-medium text-background">
          {copied ? t.copied : t.copy}
        </button>
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate">{t.blur}</span>
          <span className="flex shrink-0 gap-1">
            {([true, false] as const).map((on) => (
              <button key={String(on)} type="button" aria-pressed={fade === on} onClick={() => setFade(on)} className={choice(fade === on)}>
                {on ? t.on : t.off}
              </button>
            ))}
          </span>
        </div>
        <hr className="border-border" />
        {KNOBS.map((k) => (
          <Knob key={k.key} label={t.knobs[k.key]} hint={t.hints[k.key]} value={values[k.key]} max={k.max} step={k.step} onChange={(n) => setValues((v) => ({ ...v, [k.key]: n }))} />
        ))}
        <hr className="border-border" />
        <Knob label={t.size} hint={t.sizeHint} value={size} max={420} step={4} onChange={setSize} />
        <textarea readOnly aria-label={t.copy} value={text} rows={12} className="shrink-0 resize-none rounded-md border border-border bg-background p-2 font-mono text-caption" />
      </aside>
    </main>
  )
}
