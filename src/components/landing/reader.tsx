import * as React from "react"
import { MoveHorizontalIcon } from "lucide-react"
import { templateImage } from "@/components/template-gallery"
import extracted from "./extracted.txt?raw"

/** One page, seen by a person on one side of the line and a computer on the other. */
export function Reader() {
  const [split, setSplit] = React.useState(54)
  const [touched, setTouched] = React.useState(false)
  return (
    <div
      data-reveal="split"
      data-touched={touched || undefined}
      style={{ "--split": `${split}%` } as React.CSSProperties}
      className="split relative mx-auto aspect-[210/297] w-full max-w-[560px] rounded-[4px] sheet select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-teal"
    >
      <img
        src={templateImage("margin")}
        alt="A CV for Lina Haddad, graphic designer, as a person sees it"
        width={1500}
        height={2122}
        loading="lazy"
        className="absolute inset-0 size-full rounded-[4px]"
      />
      <pre
        aria-label="The same CV as a computer reads it"
        className="absolute inset-0 overflow-hidden rounded-[4px] bg-[#0a0a0a] p-[7%] font-mono text-[clamp(7.5px,2.15vw,12.5px)] leading-[1.75] whitespace-pre-wrap text-[#fafafa]"
        style={{ clipPath: "inset(0 calc(100% - var(--split)) 0 0)" }}
      >
        {extracted}
      </pre>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#14b8a6]"
        style={{ left: "var(--split)" }}
      >
        <span className="absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center rounded-full bg-[#14b8a6] text-[#0a0a0a] shadow-float">
          <MoveHorizontalIcon className="size-5" />
        </span>
      </div>
      <input
        type="range"
        min={4}
        max={96}
        value={split}
        onChange={(e) => {
          setTouched(true)
          setSplit(Number(e.target.value))
        }}
        aria-label="Slide between what a person sees and what a computer reads"
        aria-valuetext={`${split}% shown as a computer reads it`}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
      />
    </div>
  )
}
