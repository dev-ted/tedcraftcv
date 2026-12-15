import * as React from "react"
import { Accordion } from "@ui-sdk/react/accordion"
import { PlusIcon, UserRoundIcon } from "lucide-react"
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuTrigger,
} from "@/components/ui/menu"
import { PRESETS, newSection } from "@/cv/model"
import type { Cv, Person, Preset } from "@/cv/model"
import type { Design } from "@/cv/design"
import type { UpdateCv } from "@/cv/use-cv"
import { TextField } from "./fields"
import { PhotoField } from "./photo-field"
import { Panel, SectionEditor } from "./section-editor"

export type Open = { panel?: string; item?: string }

const OWN_SECTIONS: (Preset & { label: string })[] = [
  { label: "A paragraph", title: "", kind: "text" },
  { label: "A list", title: "", kind: "list" },
  { label: "Entries with dates", title: "", kind: "entries" },
]

const PersonPanel = React.memo(function personPanel({
  person,
  photo,
  header,
  update,
}: {
  person: Person
  photo?: string
  header: Design["header"]
  update: UpdateCv
}) {
  const field = (key: keyof Person) => ({
    id: `person-${key}`,
    value: person[key],
    onChange: (value: string) =>
      update((cv) => ({ ...cv, person: { ...cv.person, [key]: value } })),
  })
  return (
    <Panel
      value="person"
      Icon={UserRoundIcon}
      title="About you"
      summary={
        [person.fullName, person.headline]
          .map((part) => part.trim())
          .filter(Boolean)
          .join(", ") || "Your name and how to reach you"
      }
    >
      <TextField
        {...field("fullName")}
        label="Full name"
        placeholder="Naledi Mokoena"
        autoComplete="name"
      />
      <TextField
        {...field("headline")}
        label="Job title"
        placeholder="Pastry chef"
        autoComplete="organization-title"
      />
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <TextField
          {...field("phone")}
          label="Phone"
          placeholder="082 555 0143"
          type="tel"
          autoComplete="tel"
        />
        <TextField
          {...field("email")}
          label="Email"
          placeholder="naledi@example.com"
          type="email"
          autoComplete="email"
        />
        <TextField
          {...field("location")}
          label="Town or city"
          placeholder="Durban"
          autoComplete="address-level2"
        />
        <TextField
          {...field("link")}
          label="Website"
          placeholder="naledi.co.za"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="url"
        />
      </div>
      <PhotoField photo={photo} header={header} update={update} />
    </Panel>
  )
})

export function ContentPanel({
  cv,
  update,
  open,
  onOpen,
}: {
  cv: Cv
  update: UpdateCv
  open: Open
  onOpen: React.Dispatch<React.SetStateAction<Open>>
}) {
  const openItem = React.useCallback(
    (item?: string) => onOpen((current) => ({ ...current, item })),
    [onOpen]
  )
  const used = new Set(cv.sections.map((s) => s.title))
  const add = (preset: Preset) => {
    const section = newSection(preset)
    update((current) => ({
      ...current,
      sections: [...current.sections, section],
    }))
    onOpen({ panel: section.id })
    // The menu hands focus back to its button as it closes; move it on after that.
    window.setTimeout(() => {
      const heading = document.getElementById(`${section.id}-title`)
      heading?.scrollIntoView({ block: "center" })
      if (!preset.title) heading?.focus({ preventScroll: true })
    }, 200)
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Accordion
        aria-label="Parts of your CV"
        value={open.panel ? [open.panel] : []}
        onValueChange={([panel]) => onOpen({ panel })}
        className="flex flex-col gap-2.5"
      >
        <PersonPanel
          person={cv.person}
          photo={cv.photo}
          header={cv.design.header}
          update={update}
        />
        {cv.sections.map((section, index) => (
          <SectionEditor
            key={section.id}
            section={section}
            isFirst={index === 0}
            isLast={index === cv.sections.length - 1}
            update={update}
            openItem={open.panel === section.id ? open.item : undefined}
            onOpenItem={openItem}
          />
        ))}
      </Accordion>
      <Menu>
        <MenuTrigger className="flex min-h-14 w-full pressable items-center justify-center gap-2 rounded-panel border-2 border-dashed border-line text-sm font-medium transition-colors hover:border-mist/50 hover:bg-subtle/50 aria-expanded:bg-subtle">
          <PlusIcon aria-hidden className="size-4" />
          Add a section
        </MenuTrigger>
        <MenuContent side="top" className="w-(--anchor-width)">
          <MenuGroup className="grid grid-cols-2">
            {PRESETS.filter((p) => !used.has(p.title)).map((preset) => (
              <MenuItem key={preset.title} onClick={() => add(preset)}>
                {preset.title}
              </MenuItem>
            ))}
          </MenuGroup>
          <MenuGroup className="mt-1 border-t border-line">
            <MenuLabel>Or give it your own heading</MenuLabel>
            {OWN_SECTIONS.map(({ label, ...preset }) => (
              <MenuItem key={label} onClick={() => add(preset)}>
                {label}
              </MenuItem>
            ))}
          </MenuGroup>
        </MenuContent>
      </Menu>
    </div>
  )
}
