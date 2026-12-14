import type * as React from "react"
import { cn } from "cn"
import { MONTHS } from "@/cv/model"
import type { Moment } from "@/cv/model"
import { isShared } from "@/cv/store"
import { FieldTip, useFieldTip } from "./tips"

type Props<T> = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<T, "id" | "value" | "onChange">

/** Browsers remember what is typed in a field, unless they are asked not to. */
const typing = () => (isShared() ? { autoComplete: "off" } : undefined)

const labelClass = "mb-1.5 block text-sm font-medium"

export function TextField({
  id,
  label,
  onChange,
  ...input
}: Props<React.ComponentProps<"input">>) {
  const tip = useFieldTip(id)
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        className="field"
        aria-describedby={tip && `${id}-tip`}
        onChange={(event) => onChange(event.target.value)}
        {...input}
        {...typing()}
      />
      <FieldTip id={id} tip={tip} />
    </div>
  )
}

export function TextAreaField({
  id,
  label,
  hint,
  onChange,
  ...textarea
}: Props<React.ComponentProps<"textarea">> & { hint?: string }) {
  const tip = useFieldTip(id)
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        aria-describedby={
          cn(hint && `${id}-hint`, tip && `${id}-tip`) || undefined
        }
        className="field-sizing-content field min-h-28 resize-none leading-relaxed"
        onChange={(event) => onChange(event.target.value)}
        {...textarea}
        {...typing()}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-mist">
          {hint}
        </p>
      )}
      <FieldTip id={id} tip={tip} />
    </div>
  )
}

export function MomentField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: Moment
  onChange: (value: Moment) => void
}) {
  const monthTip = useFieldTip(`${id}-month`)
  const yearTip = useFieldTip(`${id}-year`)
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <select
          id={`${id}-month`}
          aria-describedby={monthTip && `${id}-month-tip`}
          aria-label={`${label}, month`}
          className={cn("field", !value.month && "text-mist")}
          value={value.month}
          onChange={(e) => onChange({ ...value, month: e.target.value })}
        >
          <option value="">Month</option>
          {MONTHS.map((month, i) => (
            <option key={month} value={String(i + 1)}>
              {month}
            </option>
          ))}
        </select>
        <input
          id={`${id}-year`}
          aria-describedby={yearTip && `${id}-year-tip`}
          aria-label={`${label}, year`}
          className="field tabular-nums"
          inputMode="numeric"
          maxLength={4}
          placeholder="Year"
          value={value.year}
          onChange={(e) =>
            onChange({ ...value, year: e.target.value.replace(/\D/g, "") })
          }
        />
      </div>
      <FieldTip id={`${id}-month`} tip={monthTip} />
      <FieldTip id={`${id}-year`} tip={yearTip} />
    </fieldset>
  )
}
