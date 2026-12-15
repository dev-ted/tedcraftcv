import * as React from "react"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion"
import {
  AlignLeftIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  BadgeCheckIcon,
  BriefcaseBusinessIcon,
  CalendarRangeIcon,
  ChevronDownIcon,
  EllipsisIcon,
  GraduationCapIcon,
  ListIcon,
  PlusIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { formatDates, itemHasContent, move, newItem, toLines } from "@/cv/model"
import type { Item, ItemSection, Section } from "@/cv/model"
import type { UpdateCv } from "@/cv/use-cv"
import { TextAreaField, TextField } from "./fields"
import { ItemFields, addLabel, itemName } from "./item-fields"

/** What a section's box shows before anything is typed in it. */
const EXAMPLES: Record<string, string> = {
  Profile:
    "Pastry chef with nine years in hotel kitchens. I run the early shift and train new staff.",
  Skills: "Food safety\nStock control\nTraining new staff",
  Languages: "isiZulu\nEnglish",
  Awards: "Employee of the year, 2023",
}

/** An icon and what goes in the section, shown until something does. */
function describe(section: Section): [Icon: LucideIcon, prompt: string] {
  switch (section.kind) {
    case "text":
      return [AlignLeftIcon, "A few sentences"]
    case "list":
      return [ListIcon, "One thing per line"]
    case "credentials":
      return [BadgeCheckIcon, "With numbers and expiry dates"]
    case "referees":
      return [UsersIcon, "People who will vouch for you"]
    case "entries":
      if (section.topic === "work")
        return [BriefcaseBusinessIcon, "Your jobs, newest first"]
      if (section.topic === "study")
        return [GraduationCapIcon, "School, courses and training"]
      return [CalendarRangeIcon, "Anything with a date"]
  }
}

const summary = (section: Section) =>
  ("items" in section
    ? section.items.filter(itemHasContent).map(itemName)
    : toLines(section.body)
  )
    .filter(Boolean)
    .join(", ")

/** The closed face of a panel: what it is, and what's in it so far. */
export function Panel({
  value,
  Icon,
  title,
  summary: text,
  actions,
  children,
}: {
  value: string
  Icon: LucideIcon
  title: string
  summary: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <AccordionItem
      value={value}
      className="group/panel scroll-mt-20 rounded-panel border border-line bg-surface transition-shadow data-open:shadow-card"
    >
      <div className="relative">
        <AccordionHeader>
          <AccordionTrigger className="flex w-full items-center gap-3 rounded-panel p-3 text-left select-none">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-subtle text-mist transition-colors group-data-open/panel:bg-teal/15 group-data-open/panel:text-teal-ink">
              <Icon aria-hidden className="size-[18px]" strokeWidth={1.75} />
            </span>
            <span className={cn("min-w-0 flex-1", actions && "pr-10")}>
              <span className="block truncate font-semibold tracking-[-0.01em]">
                {title}
              </span>
              <span className="block truncate text-sm text-mist">{text}</span>
            </span>
            <ChevronDownIcon
              aria-hidden
              className="mr-1 size-4 shrink-0 text-mist transition-transform duration-200 ease-out group-data-open/panel:rotate-180"
            />
          </AccordionTrigger>
        </AccordionHeader>
        <div className="absolute top-1/2 right-9 -translate-y-1/2 empty:hidden">
          {actions}
        </div>
      </div>
      <AccordionPanel>
        <div className="flex flex-col gap-4 px-4 pt-1 pb-4">{children}</div>
      </AccordionPanel>
    </AccordionItem>
  )
}

type Change = (section: Section, undoLabel?: string) => void

function Items({
  section,
  onChange,
  openItem,
  onOpenItem,
}: {
  section: ItemSection
  onChange: Change
  openItem?: string
  onOpenItem: (id?: string) => void
}) {
  const setItems = (items: Item[], undoLabel?: string) =>
    onChange({ ...section, items } as ItemSection, undoLabel)

  const add = () => {
    const item = newItem(section.kind)
    setItems([...section.items, item])
    onOpenItem(item.id)
    // The new form's first field, once it's there.
    window.setTimeout(
      () => document.getElementById(`${item.id}-first`)?.focus(),
      50
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Accordion
        aria-label={section.title || "Section"}
        value={openItem ? [openItem] : []}
        onValueChange={(open) => onOpenItem(open[0])}
        className="flex flex-col gap-2 empty:hidden"
      >
        {section.items.map((item, index) => {
          const name = itemName(item) || "New entry"
          const sub =
            "place" in item &&
            [item.title && item.place, formatDates(item)]
              .filter(Boolean)
              .join(", ")
          return (
            <AccordionItem
              key={item.id}
              value={item.id}
              className="group/item rounded-card border border-line data-open:bg-subtle/50"
            >
              <AccordionHeader>
                <AccordionTrigger className="flex min-h-12 w-full items-center gap-3 rounded-card px-3.5 py-2 text-left select-none">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">
                      {name}
                    </span>
                    {sub && (
                      <span className="block truncate text-sm text-mist">
                        {sub}
                      </span>
                    )}
                  </span>
                  <ChevronDownIcon
                    aria-hidden
                    className="size-4 shrink-0 text-mist transition-transform duration-200 ease-out group-data-open/item:rotate-180"
                  />
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel>
                <div className="flex flex-col gap-4 px-3.5 pt-1 pb-3">
                  <ItemFields
                    section={section}
                    item={item}
                    onChange={(next) =>
                      setItems(
                        section.items.map((i) => (i.id === next.id ? next : i))
                      )
                    }
                  />
                  <div className="-mx-1.5 flex text-mist">
                    {([-1, 1] as const).map((by) => {
                      const label = by < 0 ? "Move up" : "Move down"
                      const Arrow = by < 0 ? ArrowUpIcon : ArrowDownIcon
                      return (
                        <Hint key={by} label={label}>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`${label}: ${name}`}
                            // Stays focusable, so pressing it repeatedly works.
                            focusableWhenDisabled
                            disabled={
                              !section.items.at(index + by) || index + by < 0
                            }
                            onClick={() =>
                              setItems(move<Item>(section.items, index, by))
                            }
                          >
                            <Arrow />
                          </Button>
                        </Hint>
                      )
                    })}
                    <Hint label="Remove">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${name}`}
                        className="ml-auto hover:text-danger"
                        onClick={() =>
                          setItems(
                            section.items.filter((i) => i.id !== item.id),
                            `Removed ${name}`
                          )
                        }
                      >
                        <Trash2Icon />
                      </Button>
                    </Hint>
                  </div>
                </div>
              </AccordionPanel>
            </AccordionItem>
          )
        })}
      </Accordion>
      <Button variant="secondary" className="w-full" onClick={add}>
        <PlusIcon aria-hidden />
        {addLabel(section)}
      </Button>
    </div>
  )
}

export const SectionEditor = React.memo(function sectionEditor({
  section,
  isFirst,
  isLast,
  update,
  openItem,
  onOpenItem,
}: {
  section: Section
  isFirst: boolean
  isLast: boolean
  update: UpdateCv
  openItem?: string
  onOpenItem: (id?: string) => void
}) {
  const name = section.title.trim() || "Untitled section"
  const [Icon, prompt] = describe(section)

  const onChange: Change = (next, undoLabel) =>
    update(
      (cv) => ({
        ...cv,
        sections: cv.sections.map((s) => (s.id === next.id ? next : s)),
      }),
      undoLabel
    )
  const onMove = (by: -1 | 1) =>
    update((cv) => ({
      ...cv,
      sections: move(
        cv.sections,
        cv.sections.findIndex((s) => s.id === section.id),
        by
      ),
    }))
  const onRemove = () =>
    update(
      (cv) => ({
        ...cv,
        sections: cv.sections.filter((s) => s.id !== section.id),
      }),
      `Removed ${name}`
    )

  return (
    <Panel
      value={section.id}
      Icon={Icon}
      title={name}
      summary={summary(section) || prompt}
      actions={
        <Menu>
          <Hint label="Section options">
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Options for ${name}`}
                  className="text-mist"
                />
              }
            >
              <EllipsisIcon />
            </MenuTrigger>
          </Hint>
          <MenuContent align="end">
            <MenuItem disabled={isFirst} onClick={() => onMove(-1)}>
              <ArrowUpIcon /> Move up
            </MenuItem>
            <MenuItem disabled={isLast} onClick={() => onMove(1)}>
              <ArrowDownIcon /> Move down
            </MenuItem>
            <MenuItem danger onClick={onRemove}>
              <Trash2Icon /> Remove section
            </MenuItem>
          </MenuContent>
        </Menu>
      }
    >
      <TextField
        id={`${section.id}-title`}
        label="Heading"
        placeholder="Skills"
        value={section.title}
        onChange={(title) => onChange({ ...section, title })}
      />
      {"items" in section ? (
        <Items
          section={section}
          onChange={onChange}
          openItem={openItem}
          onOpenItem={onOpenItem}
        />
      ) : (
        <TextAreaField
          id={section.id}
          label={section.kind === "list" ? "Items" : "Text"}
          hint={
            section.kind === "list"
              ? "One per line."
              : section.title === "Profile"
                ? "Two or three sentences: what you do, how long you've done it, and what you want next."
                : undefined
          }
          placeholder={EXAMPLES[section.title]}
          value={section.body}
          onChange={(body) => onChange({ ...section, body })}
        />
      )}
    </Panel>
  )
})
