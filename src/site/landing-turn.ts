import type { SweepFrom } from '@/components/liquid-glass/glass-sweep'

/**
 * The landing page's turn: what its slide ends in. It is the kit's `sweepPage`, with what this
 * page brings of its own: a ring that opens from where the slide ended, in the kit's own palette
 * (`colors: null`), a wide colour on the edges of the screen that lingers, a tighter band and a
 * longer ripple. Everything not written here is the kit's own (`SWEEP`). Tuned in /sweep-lab,
 * which opens with these: values pasted from there that differ from `SWEEP` belong here.
 */
export const LANDING_TURN = {
  from: 'center' as SweepFrom,
  colors: null as readonly string[] | null,
  tune: { edge: 240, tones: 0.1, wake: 0, dots: 1, linger: 3, rippleRun: 1400, tight: 4, alpha: 1.5, swell: 0.2 },
}
