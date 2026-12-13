import type * as React from "react"
import { cn } from "cn"
import { MONTHS } from "@/cv/model"
import type { Moment } from "@/cv/model"

type Props<T> = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<T, "id" | "value" | "onChange">

const labelClass = "mb-1.5 block text-sm font-medium"

export function TextField({
  id,
  label,
  onChange,
  ...input
}: Props<React.ComponentProps<"input">>) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        className="field"
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />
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
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        aria-describedby={hint && `${id}-hint`}
        className="field-sizing-content field min-h-28 resize-none leading-relaxed"
        onChange={(event) => onChange(event.target.value)}
        {...textarea}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-mist">
          {hint}
        </p>
      )}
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
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <select
          id={`${id}-month`}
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
    </fieldset>
  )
}
