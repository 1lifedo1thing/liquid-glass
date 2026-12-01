import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'

const COLS = 15
const ROWS = 13

/** 1 around the middle of the grid, falling to 0 at its edge. */
const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2))
  return Math.min(1, Math.max(0, (1 - distance) / 0.45))
}

const features = [
  { value: 'display', title: 'Display', text: 'Brighter outdoors, with deeper blacks and a refresh rate that follows what is on screen.' },
  { value: 'camera', title: 'Camera', text: 'A larger sensor takes in twice the light, so a dim room still gives a sharp picture.' },
  { value: 'battery', title: 'Battery', text: 'A full day and most of the next one. Half an hour on the charger brings back half of it.' },
  { value: 'chip', title: 'Chip', text: 'Fast enough to cut a film on the train, and cool enough to do it on your lap.' },
  { value: 'sound', title: 'Sound', text: 'Four speakers that follow how you hold it, and three microphones that leave the wind out.' },
]

// Press a pill: it grows into a card with its text while the others make room. The arrows step
// from card to card without closing one; the cross, or Escape, hands the card back to its pill.
// Behind them, only the Press demo's fine grid on the page's own colour, centred on the list:
// plain DOM, every cell draws its own top and left line, fainter towards the edge.
export default function Demo() {
  return (
    <GlassAccordion className="flex h-[34rem] max-w-xl items-center gap-4 px-4 sm:gap-6">
      <div aria-hidden className="absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(15,40px)]">
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <span key={i} className="relative size-10" style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}>
            <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
            <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-5">
        <GlassAccordionPrevious aria-label="Previous feature" />
        <GlassAccordionNext aria-label="Next feature" />
      </div>
      <GlassAccordionList aria-label="Features">
        {features.map((feature) => (
          <GlassAccordionItem key={feature.value} value={feature.value}>
            <GlassAccordionTrigger>{feature.title}</GlassAccordionTrigger>
            <GlassAccordionContent>
              <p>
                <span className="font-medium">{feature.title}.</span> {feature.text}
              </p>
            </GlassAccordionContent>
          </GlassAccordionItem>
        ))}
      </GlassAccordionList>
      <GlassAccordionClose aria-label="Close" className="absolute end-4 top-4" />
    </GlassAccordion>
  )
}
