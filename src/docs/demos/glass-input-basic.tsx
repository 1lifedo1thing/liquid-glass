import { Field, FieldLabel } from '@ui-sdk/react/field'
import { HugeiconsIcon } from '@hugeicons/react'
import { Mail01Icon } from '@hugeicons/core-free-icons'
import { useState } from 'react'

import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input'

const COLS = 13
const ROWS = 7

/** 1 around the middle of the grid, falling to 0 at its edge. */
const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2))
  return Math.min(1, Math.max(0, (1 - distance) / 0.45))
}

// Press Subscribe with the field empty, or with "hollis": the Field shakes and the message rises
// in under it, then goes up and out two seconds later. Type an address: the clear button pinches
// off the field's end as a droplet; press it and the droplet melts back in.
// Behind it, only the Press demo's fine grid on the page's own colour, centred on the field (it
// stays still while the Field shakes): plain DOM, every cell draws its own top and left line,
// fainter towards the edge.
const Grid = () => (
  <div aria-hidden className="absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(13,40px)]">
    {Array.from({ length: COLS * ROWS }, (_, i) => (
      <span key={i} className="relative size-10" style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}>
        <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
        <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
      </span>
    ))}
  </div>
)

export default function Demo() {
  const [subscribed, setSubscribed] = useState('')
  return (
    <div className="relative isolate flex h-[24rem] w-full max-w-xl items-center justify-center">
      {/* The field and its button on one row, the same height. The label above the field and the
          message below it are placed off its edges, so the row is laid out by the two alone. */}
      <form
        className="flex w-full max-w-md items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setSubscribed(String(new FormData(event.currentTarget).get('email')))
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Grid />
          {/* Relative: the label and the message are placed off the Field, which is what shakes. */}
          <Field name="email" className="relative">
            <FieldLabel className="absolute bottom-full mb-2 px-4 text-sm font-medium text-neutral-900 dark:text-white">Email</FieldLabel>
            <GlassInput
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              clearLabel="Clear email"
              start={<HugeiconsIcon icon={Mail01Icon} />}
              onValueChange={() => setSubscribed('')}
              className="w-full"
            />
            <div className="absolute inset-x-0 top-full mt-2">
              <GlassInputError match="valueMissing">Enter your email address.</GlassInputError>
              <GlassInputError match="typeMismatch">Enter a valid email address.</GlassInputError>
            </div>
          </Field>
        </div>
        <GlassButton type="submit">{subscribed ? 'Subscribed' : 'Subscribe'}</GlassButton>
      </form>
    </div>
  )
}
