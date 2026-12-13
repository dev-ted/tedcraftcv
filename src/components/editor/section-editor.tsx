import * as React from "react"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  EllipsisIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Hint } from "@/components/ui/hint"
import { formatDates, move, newItem } from "@/cv/model"
import type { Item, ItemSection, Section } from "@/cv/model"
import type { UpdateCv } from "@/cv/use-cv"
import { TextAreaField } from "./fields"
import { ItemFields, addLabel, itemName } from "./item-fields"

type Change<T> = (value: T, undoLabel?: string) => void

/** Up, down and remove, with focus kept on the button that was pressed. */
function ItemActions({
  name,
  index,
  count,
  onMove,
  onRemove,
}: {
  name: string
  index: number
  count: number
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Hint label="Move up">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Move ${name} up`}
          focusableWhenDisabled
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUpIcon />
        </Button>
      </Hint>
      <Hint label="Move down">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Move ${name} down`}
          focusableWhenDisabled
          disabled={index === count - 1}
          onClick={() => onMove(1)}
        >
          <ArrowDownIcon />
        </Button>
      </Hint>
      <Hint label="Remove">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="ml-auto"
        >
          <Trash2Icon />
        </Button>
      </Hint>
    </div>
  )
}

function Items({
  section,
  onChange,
  openItem,
  onOpenItem,
}: {
  section: ItemSection
  onChange: Change<Section>
  openItem?: string
  onOpenItem: (id?: string) => void
}) {
  const setItems = (items: Item[], undoLabel?: string) =>
    onChange({ ...section, items } as ItemSection, undoLabel)

  const add = () => {
    const item =
      section.kind === "entries"
        ? newItem("entries")
        : section.kind === "credentials"
          ? newItem("credentials")
          : newItem("referees")
    setItems([...section.items, item])
    onOpenItem(item.id)
  }

  return (
    <>
      {section.items.length > 0 && (
        <Accordion
          aria-label={section.title || "Section"}
          value={openItem ? [openItem] : []}
          onValueChange={(open) => onOpenItem(open[0])}
          className="border-b border-border"
        >
          {section.items.map((item, index) => {
            const name = itemName(item) || "New entry"
            return (
              <AccordionItem
                key={item.id}
                value={item.id}
                className="border-t border-border"
              >
                <AccordionHeader>
                  <AccordionTrigger className="group/item flex min-h-13 w-full items-center gap-3 rounded-md py-2 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{name}</span>
                      {"place" in item && item.title && (
                        <span className="block truncate text-sm text-muted-foreground">
                          {[item.place, formatDates(item)]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      )}
                    </span>
                    <ChevronDownIcon
                      aria-hidden
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-data-open/item:rotate-180"
                    />
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
                  <div className="flex flex-col gap-4 pt-1 pb-4">
                    <ItemFields
                      section={section}
                      item={item}
                      onChange={(next) =>
                        setItems(
                          section.items.map((i) =>
                            i.id === next.id ? next : i
                          )
                        )
                      }
                    />
                    <ItemActions
                      name={name}
                      index={index}
                      count={section.items.length}
                      onMove={(by) =>
                        setItems(move<Item>(section.items, index, by))
                      }
                      onRemove={() =>
                        setItems(
                          section.items.filter((i) => i.id !== item.id),
                          `Removed ${name}`
                        )
                      }
                    />
                  </div>
                </AccordionPanel>
              </AccordionItem>
            )
          })}
        </Accordion>
      )}
      <Button variant="ghost" className="mt-1 -ml-3" onClick={add}>
        <PlusIcon data-icon="inline-start" />
        {addLabel(section)}
      </Button>
    </>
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
  const name = section.title || "Untitled section"
  const onChange: Change<Section> = (next, undoLabel) =>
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
    <section aria-label={name}>
      <div className="mb-2 flex items-center gap-2">
        <input
          id={`${section.id}-title`}
          aria-label="Section heading"
          value={section.title}
          placeholder="Section heading"
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="-ml-1.5 h-10 min-w-0 flex-1 truncate rounded-md bg-transparent px-1.5 text-lg font-semibold tracking-tight outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        />
        <DropdownMenu>
          <Hint label="Section options">
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Options for ${name}`}
                />
              }
            >
              <EllipsisIcon />
            </DropdownMenuTrigger>
          </Hint>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem disabled={isFirst} onClick={() => onMove(-1)}>
              <ArrowUpIcon /> Move up
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isLast} onClick={() => onMove(1)}>
              <ArrowDownIcon /> Move down
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onRemove}>
              <Trash2Icon /> Remove section
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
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
          label={name}
          hideLabel
          hint={
            section.kind === "list"
              ? "One per line."
              : section.title === "Profile"
                ? "Two or three sentences: what you do, how long you've done it, and what you want next."
                : undefined
          }
          value={section.body}
          onChange={(body) => onChange({ ...section, body })}
        />
      )}
    </section>
  )
})
