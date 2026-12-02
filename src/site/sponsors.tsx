import { Link } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight02Icon, ArrowUpRight01Icon } from '@hugeicons/core-free-icons'
import type { ComponentProps, JSX } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { localeParam, type Locale } from './i18n'
import { exactActive } from './links'
import { UI } from './ui'

// Sponsors: who they are, and every place the site shows them. One list feeds /sponsors, the
// panel beside each docs page and the logos at the end of one, so a new sponsor is one entry
// here (plus its row in the README, which GitHub cannot read from this file).
//
// What a tier gets is written in UI[locale].sponsors.tiers, and the same words are the tier's
// description on GitHub Sponsors: change them in both places or in neither.

/** Where a sponsorship is started. Also `.github/FUNDING.yml`, which puts the button on the repo. */
export const SPONSOR_URL = 'https://github.com/sponsors/bilalgursen'

/** Highest first. `columns` is how many logos share a row on /sponsors. */
export const TIERS = [
  { id: 'platinum', columns: 2 },
  { id: 'gold', columns: 2 },
  { id: 'silver', columns: 3 },
] as const

export type TierId = (typeof TIERS)[number]['id']

export type Sponsor = {
  name: string
  /** Their site. `utm_source` is added on the way out. */
  url: string
  tier: TierId
  /** The logo as an SVG on a 320 × 96 canvas, drawn in `currentColor` so it follows the theme. */
  logo: (props: ComponentProps<'svg'>) => JSX.Element
}

/** Companies, in the order they joined; the tier decides where each one stands. */
export const SPONSORS: Sponsor[] = []

/** People who sponsor without a logo: their GitHub user names. */
export const BACKERS: string[] = []

/** Gold and Platinum stand in the panel beside the page; Silver closes the page. */
const inRail = (s: Sponsor) => s.tier !== 'silver'

const byTier = (list: Sponsor[]) => TIERS.flatMap((t) => list.filter((s) => s.tier === t.id))

function outbound(url: string) {
  const u = new URL(url)
  u.searchParams.set('utm_source', 'liquidglass.onemorethink.dev')
  return u.toString()
}

const cell = 'flex items-center justify-center px-4 text-foreground transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-offset-[-2px]'

function SponsorLink({ sponsor, className, logo }: { sponsor: Sponsor; className?: string; logo?: string }) {
  return (
    <a href={outbound(sponsor.url)} target="_blank" rel="noopener sponsored" aria-label={sponsor.name} className={cn(cell, className)}>
      <sponsor.logo aria-hidden className={cn('w-full shrink-0', logo)} />
    </a>
  )
}

// ── /sponsors ──

const GRID: Record<2 | 3, string> = { 2: 'sm:grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3' }
const ROW: Record<TierId, string> = { platinum: 'h-[90px]', gold: 'h-[72px]', silver: 'h-[60px]' }
const LOGO: Record<TierId, string> = { platinum: 'max-w-[300px]', gold: 'max-w-[240px]', silver: 'max-w-[200px]' }

// A table of cells with lines between them and none around: the frame draws the outside.
const table = 'overflow-hidden rounded-xl border border-border'
const cells = '-mr-px -mb-px grid'
const line = 'border-r border-b border-border'

const h2 = 'text-title font-semibold tracking-[-0.02em] text-foreground'

export function SponsorsPage({ locale }: { locale: Locale }) {
  const t = UI[locale].sponsors
  return (
    <div className="flex min-w-0 flex-1 gap-12">
      <article className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col py-10 md:py-14">
        <header className="flex flex-col gap-3 border-b border-border pb-8">
          <p className="font-mono text-caption text-muted-foreground">{UI[locale].docs.resources}</p>
          <h1 className="font-display text-[40px] leading-[1.05] tracking-[-0.01em] text-foreground">{t.title}</h1>
          <p className="max-w-[60ch] text-lead text-muted-foreground">{t.description}</p>
          <div className="pt-1">
            <Button asChild size="sm">
              <a href={SPONSOR_URL} target="_blank" rel="noreferrer">
                {t.cta}
                <HugeiconsIcon icon={ArrowUpRight01Icon} aria-hidden className="size-3.5" />
              </a>
            </Button>
          </div>
        </header>

        {TIERS.map((tier) => {
          const list = SPONSORS.filter((s) => s.tier === tier.id)
          const copy = t.tiers[tier.id]
          // An open place wherever a row has room for one; a tier nobody holds yet is all open.
          const open = list.length === 0 || list.length % tier.columns !== 0
          return (
            <section key={tier.id} aria-labelledby={`tier-${tier.id}`} className="flex flex-col gap-4 pt-10">
              <h2 id={`tier-${tier.id}`} className={h2}>
                {copy.name}
              </h2>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-body-sm leading-relaxed text-muted-foreground marker:text-border-strong">
                {copy.perks.map((perk) => (
                  <li key={perk}>{perk}</li>
                ))}
              </ul>
              <div className={table}>
                <ul className={cn(cells, GRID[tier.columns])}>
                  {list.map((s) => (
                    <li key={s.name} className={line}>
                      <SponsorLink sponsor={s} className={ROW[tier.id]} logo={LOGO[tier.id]} />
                    </li>
                  ))}
                  {open && (
                    <li className={cn(line, list.length === 0 && 'col-span-full')}>
                      <a href={SPONSOR_URL} target="_blank" rel="noreferrer" className={cn(cell, ROW[tier.id], 'text-ui text-faint hover:text-foreground')}>
                        {t.slot}
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            </section>
          )
        })}

        <section aria-labelledby="backers" className="flex flex-col gap-4 pt-10">
          <h2 id="backers" className={h2}>
            {t.backers}
          </h2>
          {BACKERS.length === 0 ? (
            <p className="text-body-sm leading-relaxed text-muted-foreground">{t.backersEmpty}</p>
          ) : (
            <div className={table}>
              <ul className={cn(cells, GRID[3])}>
                {BACKERS.map((name) => (
                  <li key={name} className={line}>
                    <a href={`https://github.com/${name}`} target="_blank" rel="noreferrer" className={cn(cell, 'h-12 font-mono text-caption text-muted-foreground hover:text-foreground')}>
                      <span className="truncate">{name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </article>
    </div>
  )
}

// ── On a docs page ──

/** The heading of a sponsor box: it is the way to /sponsors. */
function BoxHead({ locale, id }: { locale: Locale; id: string }) {
  return (
    <h2 id={id} className="border-b border-border text-caption font-medium text-muted-foreground">
      <Link
        to="/{-$locale}/sponsors"
        params={{ locale: localeParam(locale) }}
        activeOptions={exactActive}
        className="group flex h-8 items-center justify-between pr-2.5 pl-3 transition-colors duration-150 hover:bg-muted/60 hover:text-foreground focus-visible:outline-offset-[-2px]"
      >
        {UI[locale].sponsors.title}
        <HugeiconsIcon icon={ArrowRight02Icon} aria-hidden className="size-3.5 text-faint group-hover:text-foreground motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:translate-x-0.5" />
      </Link>
    </h2>
  )
}

/** Beside the page, under "On this page" (wide screens): Platinum, then Gold. Until someone
 * holds the place, it says the place is there. */
export function SponsorRail({ locale }: { locale: Locale }) {
  const rail = byTier(SPONSORS.filter(inRail))
  return (
    <section aria-labelledby="sponsor-rail" className="mt-8 overflow-hidden rounded-xl border border-border">
      <BoxHead locale={locale} id="sponsor-rail" />
      <ul className="flex flex-col divide-y divide-border">
        {rail.map((s) => (
          <li key={s.name}>
            <SponsorLink sponsor={s} className={s.tier === 'platinum' ? 'h-[72px] px-3' : 'h-14 px-3'} logo={s.tier === 'platinum' ? undefined : 'max-w-[150px]'} />
          </li>
        ))}
        {rail.length === 0 && (
          <li>
            <Link to="/{-$locale}/sponsors" params={{ locale: localeParam(locale) }} activeOptions={exactActive} className={cn(cell, 'h-14 text-caption text-faint hover:text-foreground')}>
              {UI[locale].sponsors.slot}
            </Link>
          </li>
        )}
      </ul>
    </section>
  )
}

/** The end of a docs page: every sponsor's logo where the panel is not shown, Silver alone
 * where it is, and one line on who makes this. */
export function DocSponsors({ locale }: { locale: Locale }) {
  const t = UI[locale].sponsors
  const list = byTier(SPONSORS)
  return (
    <div className="mt-10 flex flex-col gap-5">
      {list.length > 0 && (
        <section aria-labelledby="doc-sponsors" className={cn(table, list.every(inRail) && 'xl:hidden')}>
          <BoxHead locale={locale} id="doc-sponsors" />
          <ul className={cn(cells, 'grid-cols-2 sm:grid-cols-3')}>
            {list.map((s) => (
              <li key={s.name} className={cn(line, s.tier !== 'silver' && 'col-span-full sm:col-span-1 xl:hidden')}>
                <SponsorLink sponsor={s} className={s.tier === 'silver' ? 'h-14' : 'h-[72px]'} logo={LOGO[s.tier]} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="border-l-2 border-border-strong pl-4 text-ui leading-relaxed text-muted-foreground">
        {t.note[0]}
        <a href={SPONSOR_URL} target="_blank" rel="noreferrer" className="text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-foreground">
          {t.note[1]}
        </a>
        {t.note[2]}
      </p>
    </div>
  )
}
