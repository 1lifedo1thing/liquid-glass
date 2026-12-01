import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from '@/components/liquid-glass/glass-accordion'

const COLS = 13
const ROWS = 11

/** 1 around the middle of the grid, falling to 0 at its edge. */
const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2))
  return Math.min(1, Math.max(0, (1 - distance) / 0.45))
}

const questions = [
  {
    value: 'shipping',
    question: 'How long does shipping take?',
    answer: 'Two to four working days inside the country. You get a tracking link the moment the parcel leaves us.',
  },
  {
    value: 'returns',
    question: 'Can I send something back?',
    answer: 'Yes, within 30 days and for any reason. The return label is in the box, and the refund goes out the day the parcel arrives.',
  },
  {
    value: 'gift',
    question: 'Do you wrap gifts?',
    answer: 'Tick the box at checkout. We wrap it in paper, add your note by hand and leave the price off the slip.',
  },
  {
    value: 'help',
    question: 'How do I reach a person?',
    answer: 'Write to us from the order page. Someone answers within a working day, usually much sooner.',
  },
]

// Press a question: its tile steps away from the block, its corners round, and its height springs
// open a little past its size while the answer clears from a blur. Press another and the two
// move together. Behind the tiles, only the Press demo's fine grid on the page's own colour,
// centred on them: plain DOM, every cell draws its own top and left line, fainter towards the edge.
export default function Demo() {
  return (
    <div className="relative isolate flex h-[30rem] w-full max-w-xl items-center justify-center">
      <div aria-hidden className="absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(13,40px)]">
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <span key={i} className="relative size-10" style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}>
            <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
            <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
          </span>
        ))}
      </div>
      <GlassAccordion variant="tiles" defaultValue={['shipping']} className="max-w-md">
        {questions.map((item) => (
          <GlassAccordionItem key={item.value} value={item.value}>
            <GlassAccordionTrigger>{item.question}</GlassAccordionTrigger>
            <GlassAccordionContent>{item.answer}</GlassAccordionContent>
          </GlassAccordionItem>
        ))}
      </GlassAccordion>
    </div>
  )
}
