import type { SweepFrom } from '@/components/liquid-glass/glass-sweep'

/**
 * The landing page's turn: what its slide ends in. It is the kit's `sweepPage`, with what this
 * page brings of its own: a ring that opens from where the slide ended, in four colours (read
 * from the back of its wake to its front), an evener wake, and a colour left on the edges of the
 * screen that goes sooner. Everything not written here is the kit's own (`SWEEP`). Tuned in
 * /sweep-lab, which opens with these: values pasted from there that differ from `SWEEP` belong
 * here.
 */
export const LANDING_TURN = {
  from: 'center' as SweepFrom,
  colors: ['#ffc233', '#ff7a2f', '#ff3d6e', '#b45cff'],
  tune: { edge: 30, tones: 0.15, linger: 0.3 },
}
