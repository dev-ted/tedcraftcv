import * as React from "react"
import { PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PRESETS, newSection } from "@/cv/model"
import type { Cv, Person, Preset } from "@/cv/model"
import type { UpdateCv } from "@/cv/use-cv"
import { TextField } from "./fields"
import { SectionEditor } from "./section-editor"

const OWN_SECTIONS: (Preset & { label: string })[] = [
  { label: "A paragraph", title: "", kind: "text" },
  { label: "A list", title: "", kind: "list" },
  { label: "Entries with dates", title: "", kind: "entries" },
]

const PersonEditor = React.memo(function personEditor({
  person,
  update,
}: {
  person: Person
  update: UpdateCv
}) {
  const field = (key: keyof Person) => ({
    id: `person-${key}`,
    value: person[key],
    onChange: (value: string) =>
      update((cv) => ({ ...cv, person: { ...cv.person, [key]: value } })),
  })
  return (
    <section aria-label="About you" className="flex flex-col gap-4">
      <TextField {...field("fullName")} label="Full name" autoComplete="name" />
      <TextField
        {...field("headline")}
        label="Your work, in a few words"
        autoComplete="organization-title"
      />
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <TextField
          {...field("phone")}
          label="Phone"
          type="tel"
          autoComplete="tel"
        />
        <TextField
          {...field("email")}
          label="Email"
          type="email"
          autoComplete="email"
        />
        <TextField
          {...field("location")}
          label="Town or city"
          autoComplete="address-level2"
        />
        <TextField
          {...field("link")}
          label="Website or profile, if useful"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="url"
        />
      </div>
    </section>
  )
})

export function WritePane({
  cv,
  update,
  openItem,
  onOpenItem,
}: {
  cv: Cv
  update: UpdateCv
  openItem?: string
  onOpenItem: (id?: string) => void
}) {
  const used = new Set(cv.sections.map((s) => s.title))
  const add = (preset: Preset) => {
    const section = newSection(preset)
    update((current) => ({
      ...current,
      sections: [...current.sections, section],
    }))
    // The menu hands focus back to its button as it closes; move it on after that.
    window.setTimeout(() => {
      const heading = document.getElementById(`${section.id}-title`)
      heading?.scrollIntoView({ block: "center" })
      if (!preset.title) heading?.focus({ preventScroll: true })
    }, 200)
  }

  return (
    <div className="flex flex-col gap-10">
      <PersonEditor person={cv.person} update={update} />
      {cv.sections.map((section, index) => (
        <SectionEditor
          key={section.id}
          section={section}
          isFirst={index === 0}
          isLast={index === cv.sections.length - 1}
          update={update}
          openItem={
            "items" in section && section.items.some((i) => i.id === openItem)
              ? openItem
              : undefined
          }
          onOpenItem={onOpenItem}
        />
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" size="lg" className="w-full" />}
        >
          <PlusIcon data-icon="inline-start" />
          Add a section
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          <DropdownMenuGroup>
            {PRESETS.filter((p) => !used.has(p.title)).map((preset) => (
              <DropdownMenuItem key={preset.title} onClick={() => add(preset)}>
                {preset.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>With your own heading</DropdownMenuLabel>
            {OWN_SECTIONS.map(({ label, ...preset }) => (
              <DropdownMenuItem key={label} onClick={() => add(preset)}>
                {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
