import { HugeiconsIcon } from '@hugeicons/react'
import { RotateCcwIcon } from '@hugeicons/core-free-icons'
import { useState } from 'react'

import { GlassActionButton } from '@/components/liquid-glass'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// The kit's band in orange: from a deep red-orange to amber. The button wears the middle of it.
const ORANGE = {
  a: [0.52, 0.24, 0.05],
  b: [0.05, 0.12, 0.04],
  c: [0.5, 0.5, 0.5],
  d: [0, 0, 0.25],
}

// Press it: the arrow droplet melts into the button and stays merged.
// "Start over" changes `resetKey`: the droplet splits off again and the label morphs back.
// Each new label comes in letter by letter.
// `sweep` is for the one action that changes the whole screen: the page leans in towards the
// button while the deploy runs, and on the success the band opens as a ring from under it
// (`look: 'band'`, `from: 'center'`) with the kit's own settings, only its palette turned orange (`tune.palette`: a + b × cos(2π(c × t + d))
// for red, green and blue). Give it `change` too to turn the page behind the band; leave `sweep`
// out for an ordinary action.
export default function Demo() {
  const [run, setRun] = useState(0)
  return (
    <div className="flex flex-col items-center gap-6">
      <GlassActionButton
        resetKey={run}
        size="lg"
        material="tinted"
        className="bg-[#ef6e17] text-neutral-950"
        pendingLabel="Deploying"
        successLabel="Deployed"
        onAction={() => wait(1400)}
        sweep={{ look: 'band', from: 'center', tune: { palette: ORANGE } }}
      >
        Deploy to production
      </GlassActionButton>
      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        className="flex cursor-pointer items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
      >
        <HugeiconsIcon icon={RotateCcwIcon} className="size-3.5" />
        Start over
      </button>
    </div>
  )
}
