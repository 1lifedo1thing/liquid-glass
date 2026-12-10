import type { ReactNode } from 'react'

import { GlassCarousel, GlassCarouselControls, GlassCarouselIndicators, GlassCarouselItem, GlassCarouselPlay, GlassCarouselSlides } from '@/components/liquid-glass/glass-carousel'

/** Words in the page's language (its `lang`), chosen by CSS so the first paint is already right. */
const Say = ({ en, tr }: { en: string; tr: string }) => (
  <>
    <span className="[&:lang(tr)]:hidden">{en}</span>
    <span className="hidden [&:lang(tr)]:inline">{tr}</span>
  </>
)

// What each slide shows: a scene from the life of the Prophet Muhammad (peace be upon him), in
// flat colour, drawn with plain boxes and circles. Places and things only: no one is pictured.
const dates = (
  <div className="relative size-full bg-[#EFE3CC]">
    <span className="absolute inset-x-0 bottom-0 h-[24%] bg-[#B98A5E]" />
    <span className="absolute bottom-[24%] left-1/2 aspect-[2/1] w-[56%] -translate-x-1/2 rounded-b-full bg-[#F7F1E3]" />
    <span className="absolute bottom-[50%] left-[27%] h-[9%] w-[17%] rounded-full bg-[#5B2E1A]" />
    <span className="absolute bottom-[50%] left-[42%] h-[9%] w-[17%] rounded-full bg-[#7A3F22]" />
    <span className="absolute bottom-[50%] left-[57%] h-[9%] w-[17%] rounded-full bg-[#5B2E1A]" />
    <span className="absolute bottom-[57%] left-[34%] h-[9%] w-[17%] rounded-full bg-[#7A3F22]" />
    <span className="absolute bottom-[57%] left-[49%] h-[9%] w-[17%] rounded-full bg-[#3F2013]" />
    <span className="absolute bottom-[64%] left-[42%] h-[9%] w-[17%] rounded-full bg-[#5B2E1A]" />
  </div>
)
const house = (
  <div className="relative size-full bg-[#F3D9B4]">
    <span className="absolute inset-x-0 bottom-0 h-[22%] bg-[#D9B07A]" />
    <span className="absolute bottom-[22%] left-[18%] h-[38%] w-[64%] bg-[#C99A6B]" />
    <span className="absolute bottom-[60%] left-[14%] h-[5%] w-[72%] rounded-full bg-[#5E7A3A]" />
    <span className="absolute bottom-[64%] left-[18%] h-[3%] w-[64%] rounded-full bg-[#7C9A4B]" />
    <span className="absolute bottom-[22%] left-[42%] h-[24%] w-[16%] rounded-t-full bg-[#5B3A24]" />
    <span className="absolute bottom-[42%] left-[66%] aspect-square w-[8%] bg-[#5B3A24]" />
  </div>
)
const desert = (
  <div className="relative size-full bg-[#F6C9A0]">
    <span className="absolute top-[16%] left-[58%] aspect-square w-[24%] rounded-full bg-[#FFF0D2]" />
    <span className="absolute inset-x-0 bottom-0 h-[26%] bg-[#C98B52]" />
    <span className="absolute bottom-[26%] left-[42%] aspect-[2/1] w-[58%] rounded-t-full bg-[#E3A769]" />
    <span className="absolute bottom-[26%] left-0 aspect-[2/1] w-[52%] rounded-t-full bg-[#C98B52]" />
    <span className="absolute bottom-[12%] left-[24%] h-[2.5%] w-[10%] rounded-full bg-[#9C6638]" />
    <span className="absolute bottom-[8%] left-[42%] h-[2.5%] w-[10%] rounded-full bg-[#9C6638]" />
    <span className="absolute bottom-[12%] left-[60%] h-[2.5%] w-[10%] rounded-full bg-[#9C6638]" />
  </div>
)
const hira = (
  <div className="relative size-full bg-[#22304F]">
    <span className="absolute top-[14%] left-[16%] aspect-square w-[16%] rounded-full bg-[#F6E7C1]" />
    <span className="absolute top-[11%] left-[21%] aspect-square w-[16%] rounded-full bg-[#22304F]" />
    <span className="absolute top-[18%] left-[62%] aspect-square w-[2%] rounded-full bg-[#F6E7C1]" />
    <span className="absolute top-[30%] left-[78%] aspect-square w-[2%] rounded-full bg-[#F6E7C1]" />
    <span className="absolute top-[10%] left-[46%] aspect-square w-[2%] rounded-full bg-[#F6E7C1]" />
    <span className="absolute inset-x-0 bottom-0 h-[20%] bg-[#4A3B33]" />
    <span className="absolute bottom-[20%] left-[14%] aspect-[2/1] w-[72%] rounded-t-full bg-[#6B574A]" />
    <span className="absolute bottom-[20%] left-0 aspect-[2/1] w-[40%] rounded-t-full bg-[#4A3B33]" />
    <span className="absolute bottom-[38%] left-[44%] h-[12%] w-[12%] rounded-t-full bg-[#1A1412]" />
  </div>
)
const mosque = (
  <div className="relative size-full bg-[#DCE7E4]">
    <span className="absolute inset-x-0 bottom-0 h-[22%] bg-[#E3C79A]" />
    <span className="absolute bottom-[22%] left-[18%] h-[38%] w-[7%] bg-[#8A5A36]" />
    <span className="absolute bottom-[22%] left-[37%] h-[38%] w-[7%] bg-[#8A5A36]" />
    <span className="absolute bottom-[22%] left-[56%] h-[38%] w-[7%] bg-[#8A5A36]" />
    <span className="absolute bottom-[22%] left-[75%] h-[38%] w-[7%] bg-[#8A5A36]" />
    <span className="absolute bottom-[60%] left-[10%] h-[6%] w-[80%] rounded-full bg-[#5E7A3A]" />
    <span className="absolute bottom-[65%] left-[14%] h-[4%] w-[72%] rounded-full bg-[#7C9A4B]" />
  </div>
)

const SLIDES: { scene: ReactNode; name: ReactNode; detail: ReactNode; place: ReactNode }[] = [
  { scene: desert, name: <Say en="The road of the Hijra" tr="Hicret yolu" />, detail: <Say en="Across the desert, from Mecca to Medina" tr="Çölü aşarak Mekke'den Medine'ye" />, place: <Say en="622" tr="622" /> },
  { scene: dates, name: <Say en="Dates" tr="Hurma" />, detail: <Say en="He broke his fast with dates" tr="Orucunu hurmayla açardı" />, place: <Say en="Medina" tr="Medine" /> },
  { scene: house, name: <Say en="His house" tr="Hâne-i Saâdet" />, detail: <Say en="Mud brick, roofed with palm branches" tr="Kerpiçten, üstü hurma dallarıyla örtülü" />, place: <Say en="Medina" tr="Medine" /> },
  { scene: hira, name: <Say en="The cave of Hira" tr="Hira mağarası" />, detail: <Say en="On Mount Nur, where the first revelation came" tr="Nur Dağı'nda, ilk vahyin geldiği yer" />, place: <Say en="Mecca" tr="Mekke" /> },
  { scene: mosque, name: <Say en="The Prophet's Mosque" tr="Mescid-i Nebevî" />, detail: <Say en="Its pillars were palm trunks" tr="Direkleri hurma gövdesindendi" />, place: <Say en="Medina" tr="Medine" /> },
]

// Drag the row, flick it, swipe on a trackpad, use the arrow keys, or tap a neighbour: the slide
// in the middle is whole and its neighbours wait at the sides, smaller and dimmer, going out of
// focus towards the ends. Under it, in the kit's glass: a play button and a pill of dots whose
// current one is a bar. Press play and the bar fills as each slide's time runs; the pointer over
// the carousel holds it. The controls are written out here to leave previous and next out: an
// empty GlassCarouselControls brings them too.
export default function Demo() {
  return (
    // The row runs from one side of the stage to the other (`data-bleed`: the site's stages drop their side padding for it).
    <div data-bleed className="flex w-full items-center justify-center py-6">
      <GlassCarousel aria-label="From the life of the Prophet" interval={5000} defaultPage={2} slideSize="min(72cqw, 308px)">
        <GlassCarouselSlides bend>
          {SLIDES.map((slide, i) => (
            <GlassCarouselItem key={i}>
              <article className="grid gap-3">
                <div className="aspect-square overflow-hidden rounded-[20px]">{slide.scene}</div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-px px-1">
                  <h4 className="truncate text-[13px] leading-[1.1] font-medium text-neutral-900 dark:text-white">{slide.name}</h4>
                  <span className="row-span-2 text-[13px] leading-[1.4] text-neutral-900 tabular-nums dark:text-white">{slide.place}</span>
                  <p className="truncate text-xs leading-[1.4] text-neutral-500 dark:text-neutral-400">{slide.detail}</p>
                </div>
              </article>
            </GlassCarouselItem>
          ))}
        </GlassCarouselSlides>
        <GlassCarouselControls className="justify-center">
          <GlassCarouselPlay />
          <GlassCarouselIndicators />
        </GlassCarouselControls>
      </GlassCarousel>
    </div>
  )
}
