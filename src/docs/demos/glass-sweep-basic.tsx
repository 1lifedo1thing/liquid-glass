import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { GlassButton } from '@/components/liquid-glass'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'

const COLS = 13
const ROWS = 7

/** 1 around the middle of the grid, falling to 0 at its edge. */
const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2))
  return Math.min(1, Math.max(0, (1 - distance) / 0.45))
}

// Press it: the page leans in towards the top of the screen, where the band will come from,
// while the payment runs, is struck further in when it is done, and a band of colour comes down
// the whole screen with the next page behind it.
// `work` is what the page waits on (a timer stands in for the request here) and `change` what
// turns the page. It runs inside a view transition, so the new page has to be there when it
// returns: a state update is flushed at once.
// The button takes no second press until the turn is over: the sweep sees to that.
// `sweepPage` returns false where nothing can play (reduced motion, no WebGL, no view
// transitions): the page then just turns.
// Behind the button, only the Press demo's fine grid on the page's own colour, centred on it:
// plain DOM, every cell draws its own top and left line, fainter towards the edge.
export default function Demo() {
  const [paid, setPaid] = useState(false)
  const turning = useRef(false)
  const turn = (button: Element) => {
    if (turning.current) return
    turning.current = true
    const work = new Promise((done) => setTimeout(done, 600))
    const change = () => {
      turning.current = false
      flushSync(() => setPaid((was) => !was))
    }
    if (!sweepPage({ ...sweepFrom(button), work, change })) work.then(change)
  }
  return (
    <div className="relative isolate flex h-[22rem] w-full max-w-xl flex-col items-center justify-center gap-6 text-center">
      <div aria-hidden className="absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(13,40px)]">
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <span key={i} className="relative size-10" style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}>
            <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
            <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
          </span>
        ))}
      </div>
      {/* As tall above the button as below it, so the button stays in the middle of the grid. */}
      <p className="flex h-10 items-end text-4xl font-semibold tracking-tight text-neutral-900 tabular-nums dark:text-white">{paid ? 'Paid' : '$48.00'}</p>
      <GlassButton size="lg" onClick={(event) => turn(event.currentTarget)}>
        {paid ? 'Back to the order' : 'Pay now'}
      </GlassButton>
      <p className="h-10 text-sm text-neutral-500 dark:text-neutral-400">{paid ? 'A receipt is on its way.' : 'Two tickets, Friday at 20:00'}</p>
    </div>
  )
}
