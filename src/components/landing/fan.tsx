import { templateImage } from "@/components/template-gallery"
import { TEMPLATES } from "@/cv/design"
import { nth } from "@/lib/use-reveal"
import { useStart } from "@/lib/use-start"

/** The layouts shown on the homepage. */
export const HOME_IDS = [
  "ledger",
  "banner",
  "register",
  "margin",
  "timeline",
  "compact",
] as const

/** The six layouts, dealt out like a hand of cards. On a phone they slide sideways. */
export function Fan() {
  const { start, problem } = useStart()
  return (
    <>
      {problem && <div className="mt-6 px-4 text-center">{problem}</div>}
      <ul
        data-reveal="deal"
        className="deal mx-auto flex max-w-[1500px] snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto px-4 pt-10 pb-12 sm:scroll-px-8 sm:px-8 lg:justify-center lg:gap-0 lg:overflow-visible lg:pt-24 lg:pb-20"
      >
        {HOME_IDS.map((id, i) => {
          const { name, about } = TEMPLATES[id]
          return (
            <li
              key={id}
              style={nth(i)}
              className="w-[70vw] max-w-[300px] shrink-0 snap-start lg:-mx-[3.1%] lg:w-[22%] lg:max-w-none lg:shrink lg:hover:z-10 lg:has-focus-visible:z-10"
            >
              <button
                type="button"
                onClick={() => start(id)}
                aria-label={`Start a CV with ${name}`}
                className="block w-full pressable rounded-[6px] text-left transition-transform duration-300 ease-out lg:hover:-translate-y-10 lg:hover:scale-[1.06] lg:focus-visible:-translate-y-10"
              >
                <img
                  src={templateImage(id)}
                  alt=""
                  width={1500}
                  height={2122}
                  loading="lazy"
                  className="block aspect-[210/297] h-auto w-full rounded-[4px] sheet"
                />
                <span className="mt-4 block pl-1 font-semibold tracking-[-0.01em]">
                  {name}
                  <span className="block text-sm font-normal text-mist lg:max-w-[58%]">
                    {about}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
