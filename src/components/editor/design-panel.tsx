import type * as React from "react"
import { CheckIcon, RotateCcwIcon } from "lucide-react"
import { cn } from "cn"
import "@fontsource/carlito/latin-400.css"
import "@fontsource/charis-sil/latin-400.css"
import "@fontsource/fira-sans/latin-400.css"
import "@fontsource/inter/latin-400.css"
import "@fontsource/lexend/latin-400.css"
import "@fontsource/noto-sans/latin-400.css"
import { templateImage } from "@/components/template-gallery"
import { FitButton } from "./fit"
import type { Fit } from "./fit"
import { Button } from "@/components/ui/button"
import { Range } from "@/components/ui/range"
import { Segmented } from "@/components/ui/segmented"
import {
  ACCENTS,
  FONTS,
  TEMPLATES,
  TEMPLATE_IDS,
  contrast,
  designFor,
  SIZE,
  SPACING,
} from "@/cv/design"
import type { Design, FontId } from "@/cv/design"
import type { UpdateCv } from "@/cv/use-cv"

const CSS_FAMILY: Record<FontId, string> = {
  carlito: "Carlito",
  "noto-sans": "Noto Sans",
  inter: "Inter",
  "fira-sans": "Fira Sans",
  lexend: "Lexend",
  "charis-sil": "Charis SIL",
}

// Each choice drawn small: x, y, width and height of its strokes, strong ones first.
type Stroke = [x: number, y: number, width: number, height: number]
type Choice<T> = {
  value: T
  label: string
  strong: Stroke[]
  faint?: Stroke[]
  tint?: Stroke
}

const HEADERS: Choice<Design["header"]>[] = [
  {
    value: "left",
    label: "Left",
    strong: [[4, 7, 20, 4]],
    faint: [
      [4, 15, 30, 2],
      [4, 20, 22, 2],
    ],
  },
  {
    value: "centre",
    label: "Centred",
    strong: [[12, 7, 20, 4]],
    faint: [
      [8, 15, 28, 2],
      [13, 20, 18, 2],
    ],
  },
  {
    value: "split",
    label: "Split",
    strong: [
      [4, 8, 17, 4],
      [4, 23, 36, 1],
    ],
    faint: [
      [4, 16, 12, 2],
      [29, 8, 11, 2],
      [27, 12, 13, 2],
      [31, 16, 9, 2],
    ],
  },
  {
    value: "band",
    label: "Band",
    strong: [[0, 0, 44, 15]],
    faint: [
      [4, 20, 32, 2],
      [4, 25, 24, 2],
    ],
  },
  {
    value: "placard",
    label: "Chip",
    strong: [
      [4, 6, 10, 10],
      [18, 8, 18, 4],
    ],
    faint: [
      [18, 16, 22, 2],
      [4, 22, 28, 2],
    ],
  },
  {
    value: "selvedge",
    label: "Stripes",
    strong: [
      [0, 1, 44, 2],
      [0, 5, 44, 2],
      [0, 9, 44, 2],
    ],
    faint: [
      [4, 16, 24, 2],
      [4, 21, 32, 2],
    ],
  },
  {
    value: "stub",
    label: "Ticket",
    strong: [
      [4, 4, 22, 4],
      [4, 12, 36, 1],
      [4, 16, 2, 2],
      [10, 16, 2, 2],
      [16, 16, 2, 2],
      [22, 16, 2, 2],
      [28, 16, 2, 2],
      [34, 16, 2, 2],
    ],
    faint: [
      [4, 22, 30, 2],
      [4, 26, 22, 2],
    ],
  },
  {
    value: "spine",
    label: "Edge",
    strong: [[0, 0, 4, 28]],
    faint: [
      [10, 6, 22, 3],
      [10, 13, 28, 2],
      [10, 18, 20, 2],
    ],
  },
  {
    value: "mast",
    label: "Masthead",
    strong: [
      [8, 3, 28, 5],
      [4, 12, 36, 2],
      [4, 16, 36, 1],
    ],
    faint: [
      [10, 21, 24, 2],
      [14, 25, 16, 2],
    ],
  },
]

const HEADINGS: Choice<Design["headings"]>[] = [
  {
    value: "plain",
    label: "Plain",
    strong: [[4, 6, 14, 3]],
    faint: [
      [4, 13, 36, 2],
      [4, 18, 30, 2],
    ],
  },
  {
    value: "rule",
    label: "Ruled",
    strong: [
      [4, 5, 14, 3],
      [4, 11, 36, 1],
    ],
    faint: [
      [4, 16, 36, 2],
      [4, 21, 28, 2],
    ],
  },
  {
    value: "bar",
    label: "Shaded",
    tint: [2, 3, 40, 9],
    strong: [[5, 6, 14, 3]],
    faint: [
      [5, 16, 34, 2],
      [5, 21, 26, 2],
    ],
  },
  {
    value: "side",
    label: "In the margin",
    strong: [[4, 7, 9, 3]],
    faint: [
      [17, 7, 23, 2],
      [17, 12, 20, 2],
      [17, 17, 23, 2],
      [17, 22, 14, 2],
    ],
  },
]

const DATES: Choice<Design["dates"]>[] = [
  {
    value: "right",
    label: "Right",
    strong: [[31, 7, 9, 3]],
    faint: [
      [4, 7, 18, 3],
      [4, 14, 30, 2],
      [4, 19, 26, 2],
    ],
  },
  {
    value: "left",
    label: "Left",
    strong: [[4, 7, 9, 3]],
    faint: [
      [17, 7, 18, 3],
      [17, 14, 23, 2],
      [17, 19, 19, 2],
    ],
  },
  {
    value: "under",
    label: "Below",
    strong: [[4, 13, 12, 3]],
    faint: [
      [4, 6, 18, 3],
      [4, 20, 32, 2],
    ],
  },
]

const LISTS: Choice<Design["lists"]>[] = [
  {
    value: "columns",
    label: "Columns",
    strong: [],
    faint: [
      [4, 8, 10, 2],
      [17, 8, 10, 2],
      [30, 8, 10, 2],
      [4, 14, 10, 2],
      [17, 14, 10, 2],
      [30, 14, 10, 2],
    ],
  },
  {
    value: "bullets",
    label: "Bullets",
    strong: [
      [4, 6, 2, 2],
      [4, 13, 2, 2],
      [4, 20, 2, 2],
    ],
    faint: [
      [9, 6, 20, 2],
      [9, 13, 26, 2],
      [9, 20, 16, 2],
    ],
  },
  {
    value: "line",
    label: "One line",
    strong: [],
    faint: [
      [4, 10, 36, 2],
      [4, 15, 24, 2],
    ],
  },
]

function Group({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <fieldset className="border-t border-line pt-5">
      <legend className="float-left mb-3 w-full text-sm font-medium">
        {title}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

function Choices<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string
  options: Choice<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(4.25rem, 1fr))",
      }}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="pressable cursor-pointer text-center"
        >
          <input
            type="radio"
            name={name}
            className="peer sr-only"
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <svg
            viewBox="0 0 44 28"
            aria-hidden
            className="w-full rounded-[8px] bg-subtle text-mist ring-1 ring-line transition-shadow peer-checked:text-ink peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-teal"
            fill="currentColor"
          >
            {option.tint && <Bar at={option.tint} opacity={0.15} />}
            {option.faint?.map((at, i) => (
              <Bar key={i} at={at} opacity={0.35} />
            ))}
            {option.strong.map((at, i) => (
              <Bar key={i} at={at} opacity={1} />
            ))}
          </svg>
          <span className="mt-1.5 block text-xs text-mist peer-checked:font-medium peer-checked:text-ink">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  )
}

const Bar = ({ at, opacity }: { at: Stroke; opacity: number }) => (
  <rect
    x={at[0]}
    y={at[1]}
    width={at[2]}
    height={at[3]}
    rx={Math.min(at[3] / 2, 1)}
    opacity={opacity}
  />
)

export function DesignPanel({
  design,
  update,
  fit,
}: {
  design: Design
  update: UpdateCv
  fit: Fit
}) {
  const set = (change: Partial<Design>) =>
    update((cv) => ({ ...cv, design: { ...cv.design, ...change } }))

  const { template } = design
  const original = designFor(template, design.paper)
  const isChanged = (Object.keys(original) as (keyof Design)[]).some(
    (key) => original[key] !== design[key]
  )
  /** Puts back a layout's own look. Undo is offered if that loses choices. */
  const use = (id: Design["template"]) =>
    update(
      (cv) => ({ ...cv, design: designFor(id, cv.design.paper) }),
      isChanged ? `Switched to ${TEMPLATES[id].name}` : undefined
    )
  const isOwnAccent = !ACCENTS.some(([hex]) => hex === design.accent)

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-3 flex w-full items-center justify-between text-sm font-medium">
          Layout
        </legend>
        <div className="grid grid-cols-3 gap-3">
          {TEMPLATE_IDS.map((id) => (
            <label key={id} className="pressable cursor-pointer text-center">
              <input
                type="radio"
                name="template"
                className="peer sr-only"
                checked={template === id}
                onChange={() => use(id)}
              />
              <img
                src={templateImage(id, "-small")}
                alt=""
                width={420}
                height={594}
                className="aspect-[210/262] h-auto w-full rounded-[8px] bg-white object-cover object-top ring-1 ring-line ring-offset-paper transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-teal"
              />
              <span className="mt-1.5 block text-xs text-mist peer-checked:font-medium peer-checked:text-ink">
                {TEMPLATES[id].name}
              </span>
            </label>
          ))}
        </div>
        {isChanged && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-3 -ml-3 text-mist"
            onClick={() => use(template)}
          >
            <RotateCcwIcon aria-hidden />
            Put {TEMPLATES[template].name} back to how it was
          </Button>
        )}
      </fieldset>

      <Group title="Colour">
        <div className="flex flex-wrap gap-2.5 pointer-coarse:justify-between pointer-coarse:gap-0">
          {ACCENTS.map(([hex, name]) => (
            <label key={hex} title={name} className="pressable cursor-pointer">
              <input
                type="radio"
                name="accent"
                aria-label={name}
                className="peer sr-only"
                checked={design.accent === hex}
                onChange={() => set({ accent: hex })}
              />
              <span
                style={{ backgroundColor: hex }}
                className="grid size-8 place-items-center rounded-full text-transparent ring-1 ring-line ring-offset-2 ring-offset-surface transition-shadow peer-checked:text-white peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-teal pointer-coarse:size-9"
              >
                <CheckIcon aria-hidden className="size-4" strokeWidth={3} />
              </span>
            </label>
          ))}
          <label
            title="Your own colour"
            className={cn(
              "relative grid size-8 pressable place-items-center rounded-full ring-1 ring-line ring-offset-2 ring-offset-surface transition-shadow has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-teal pointer-coarse:size-9",
              isOwnAccent
                ? "ring-2 ring-ink"
                : "bg-[conic-gradient(#e11d48,#d97706,#65a30d,#0d9488,#2563eb,#9333ea,#e11d48)]"
            )}
            style={isOwnAccent ? { backgroundColor: design.accent } : undefined}
          >
            <input
              type="color"
              aria-label="Your own colour"
              value={design.accent}
              onChange={(e) => set({ accent: e.target.value })}
              className="absolute inset-0 size-full opacity-0"
            />
          </label>
        </div>
        {contrast(design.accent, "#ffffff") < 4.5 && (
          <p className="mt-3 text-sm text-mist">
            That's pale for text on white, so headings use a darker shade of it.
          </p>
        )}
      </Group>

      <Group title="Font">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FONTS) as FontId[]).map((id) => (
            <label key={id} className="pressable cursor-pointer">
              <input
                type="radio"
                name="font"
                className="peer sr-only"
                checked={design.font === id}
                onChange={() => set({ font: id })}
              />
              <span
                style={{ fontFamily: `"${CSS_FAMILY[id]}", sans-serif` }}
                className="flex h-11 items-center rounded-field px-3.5 text-[17px] ring-1 ring-line transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-teal"
              >
                {FONTS[id]}
              </span>
            </label>
          ))}
        </div>
      </Group>

      <div className="flex flex-col gap-4 border-t border-line pt-5">
        {fit.pages > 0 && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <p role="status" className="min-w-0 text-mist">
              {fit.problem ??
                `Your CV is ${fit.pages + 1} pages. This tightens the space first, then the text.`}
            </p>
            <FitButton fit={fit} />
          </div>
        )}
        <Range
          label="Text size"
          value={design.size}
          display={`${design.size} pt`}
          {...SIZE}
          onChange={(size) => set({ size })}
        />
        <Range
          label="Spacing"
          value={design.spacing}
          display={`${Math.round(design.spacing * 100)}%`}
          {...SPACING}
          onChange={(spacing) =>
            set({ spacing: Math.round(spacing * 100) / 100 })
          }
        />
        <div>
          <p className="mb-2 text-sm font-medium">Margins</p>
          <Segmented
            label="Margins"
            value={design.margin}
            onChange={(margin) => set({ margin })}
            options={[
              { value: "narrow", label: "Narrow" },
              { value: "normal", label: "Normal" },
              { value: "wide", label: "Wide" },
            ]}
          />
        </div>
      </div>

      <Group title="Your name">
        <Choices
          name="header"
          options={HEADERS}
          value={design.header}
          onChange={(header) => set({ header })}
        />
      </Group>
      <Group title="Headings">
        <Choices
          name="headings"
          options={HEADINGS}
          value={design.headings}
          onChange={(headings) => set({ headings })}
        />
      </Group>
      <Group title="Dates">
        <Choices
          name="dates"
          // With headings in the margin there's no room for dates there too.
          options={
            design.headings === "side"
              ? DATES.filter((d) => d.value !== "left")
              : DATES
          }
          value={
            design.headings === "side" && design.dates === "left"
              ? "under"
              : design.dates
          }
          onChange={(dates) => set({ dates })}
        />
      </Group>
      <Group title="Lists">
        <Choices
          name="lists"
          options={LISTS}
          value={design.lists}
          onChange={(lists) => set({ lists })}
        />
      </Group>
      <div className="border-t border-line pt-5">
        <p className="mb-2 text-sm font-medium">Paper</p>
        <Segmented
          label="Paper"
          value={design.paper}
          onChange={(paper) => set({ paper })}
          options={[
            { value: "A4", label: "A4" },
            { value: "LETTER", label: "US Letter" },
          ]}
        />
      </div>
    </div>
  )
}
