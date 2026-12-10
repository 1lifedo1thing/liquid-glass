import type { ReactNode } from 'react'

import { GlassCarousel, GlassCarouselControls, GlassCarouselIndicators, GlassCarouselItem, GlassCarouselPlay, GlassCarouselSlides } from '@/components/liquid-glass/glass-carousel'

/** Words in the page's language (its `lang`), chosen by CSS so the first paint is already right. */
const Say = ({ en, tr }: { en: string; tr: string }) => (
  <>
    <span className="[&:lang(tr)]:hidden">{en}</span>
    <span className="hidden [&:lang(tr)]:inline">{tr}</span>
  </>
)

// What each slide shows: a still life in flat colour, drawn with plain boxes and circles.
const lamp = (
  <div className="relative size-full bg-[#E7DFD3]">
    <span className="absolute inset-x-0 bottom-0 h-[22%] bg-[#3B2A20]" />
    <span className="absolute bottom-[22%] left-1/2 h-[4%] w-[24%] -translate-x-1/2 rounded-t-full bg-white" />
    <span className="absolute bottom-[26%] left-1/2 h-[24%] w-[5%] -translate-x-1/2 bg-white" />
    <span className="absolute bottom-[48%] left-1/2 h-[24%] w-[48%] -translate-x-1/2 rounded-t-full bg-[#FFF1CF]" />
  </div>
)
const carafe = (
  <div className="relative size-full bg-[#CFE0E4]">
    <span className="absolute inset-x-0 bottom-0 h-[20%] bg-[#F4F1EA]" />
    <span className="absolute bottom-[20%] left-[32%] h-[44%] w-[26%] rounded-t-[36%] rounded-b-[14%] bg-[#8FB7C2]" />
    <span className="absolute bottom-[62%] left-[40%] h-[14%] w-[10%] rounded-t-md bg-[#8FB7C2]" />
    <span className="absolute bottom-[20%] left-[32%] h-[26%] w-[26%] rounded-b-[14%] bg-[#5E96A6]" />
    <span className="absolute bottom-[20%] left-[64%] h-[16%] w-[13%] rounded-b-[24%] bg-[#8FB7C2]" />
  </div>
)
const dusk = (
  <div className="relative size-full bg-[#F2B8A0]">
    <span className="absolute top-[24%] left-1/2 aspect-square w-[36%] -translate-x-1/2 rounded-full bg-[#FFE9C7]" />
    <span className="absolute inset-x-0 bottom-0 h-[42%] bg-[#2E4A6B]" />
    <span className="absolute bottom-[32%] left-1/2 h-[2.5%] w-[30%] -translate-x-1/2 rounded-full bg-[#FFE9C7]" />
    <span className="absolute bottom-[24%] left-1/2 h-[2.5%] w-[20%] -translate-x-1/2 rounded-full bg-[#FFE9C7]" />
    <span className="absolute bottom-[16%] left-1/2 h-[2.5%] w-[10%] -translate-x-1/2 rounded-full bg-[#FFE9C7]" />
  </div>
)
const bowls = (
  <div className="relative size-full bg-[#DAD5C8]">
    <span className="absolute inset-x-0 bottom-0 h-[24%] bg-[#8A6F56]" />
    <span className="absolute bottom-[24%] left-1/2 h-[16%] w-[52%] -translate-x-1/2 rounded-b-full bg-[#F6F3EC]" />
    <span className="absolute bottom-[41%] left-1/2 h-[14%] w-[44%] -translate-x-1/2 rounded-b-full bg-[#C7714F]" />
    <span className="absolute bottom-[56%] left-1/2 h-[12%] w-[36%] -translate-x-1/2 rounded-b-full bg-[#2F4F46]" />
  </div>
)
const throwBlanket = (
  <div className="relative size-full bg-[#EDE6DA]">
    <span className="absolute inset-x-0 bottom-0 h-[20%] bg-[#C9BBA6]" />
    <span className="absolute bottom-[20%] left-[20%] h-[15%] w-[60%] rounded-2xl bg-[#B7C4A8]" />
    <span className="absolute bottom-[36%] left-[23%] h-[15%] w-[54%] rounded-2xl bg-[#E2A46F]" />
    <span className="absolute bottom-[52%] left-[26%] h-[15%] w-[48%] rounded-2xl bg-[#F7F2E8]" />
  </div>
)

const SLIDES: { scene: ReactNode; name: ReactNode; detail: ReactNode; price: string }[] = [
  { scene: bowls, name: <Say en="Stoneware bowls" tr="Seramik kâseler" />, detail: <Say en="Set of three, glazed by hand" tr="Üçlü takım, elde sırlanmış" />, price: '$84' },
  { scene: lamp, name: <Say en="Dome table lamp" tr="Kubbe masa lambası" />, detail: <Say en="Opal glass shade, dimmable" tr="Opal cam başlık, kısılabilir" />, price: '$310' },
  { scene: throwBlanket, name: <Say en="Wool throws" tr="Yün battaniyeler" />, detail: <Say en="Three colours, 130 × 180 cm" tr="Üç renk, 130 × 180 cm" />, price: '$120' },
  { scene: carafe, name: <Say en="Glass carafe" tr="Cam sürahi" />, detail: <Say en="With a cup, holds one litre" tr="Bardağıyla, bir litre alır" />, price: '$58' },
  { scene: dusk, name: <Say en="Sea at dusk" tr="Alacakaranlıkta deniz" />, detail: <Say en="Print on cotton paper, 50 × 50 cm" tr="Pamuklu kâğıda baskı, 50 × 50 cm" />, price: '$140' },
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
      <GlassCarousel aria-label="New in the shop" interval={5000} defaultPage={2} slideSize="min(72cqw, 296px)">
        <GlassCarouselSlides bend>
          {SLIDES.map((slide, i) => (
            <GlassCarouselItem key={i}>
              <article className="grid gap-3">
                <div className="aspect-square overflow-hidden rounded-[20px]">{slide.scene}</div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-px px-1">
                  <h4 className="truncate text-[13px] leading-[1.1] font-medium text-neutral-900 dark:text-white">{slide.name}</h4>
                  <span className="row-span-2 text-[13px] leading-[1.4] text-neutral-900 tabular-nums dark:text-white">{slide.price}</span>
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
