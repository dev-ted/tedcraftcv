import type * as React from "react"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { MONTHS } from "@/cv/model"
import type { Moment } from "@/cv/model"

export function TextField({
  id,
  label,
  value,
  onChange,
  ...input
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
} & Omit<React.ComponentProps<typeof Input>, "onChange" | "value" | "id">) {
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />
    </Field>
  )
}

export function TextAreaField({
  id,
  label,
  hideLabel,
  hint,
  value,
  onChange,
  ...textarea
}: {
  id: string
  label: string
  hideLabel?: boolean
  hint?: string
  value: string
  onChange: (value: string) => void
} & Omit<React.ComponentProps<typeof Textarea>, "onChange" | "value" | "id">) {
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </FieldLabel>
      <Textarea
        id={id}
        value={value}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
        {...textarea}
      />
      {hint && (
        <FieldDescription id={`${id}-hint`} className="text-[13px]">
          {hint}
        </FieldDescription>
      )}
    </Field>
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
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <NativeSelect
          id={`${id}-month`}
          aria-label={`${label}, month`}
          className="w-full"
          value={value.month}
          onChange={(e) => onChange({ ...value, month: e.target.value })}
        >
          <NativeSelectOption value="">Month</NativeSelectOption>
          {MONTHS.map((month, i) => (
            <NativeSelectOption key={month} value={String(i + 1)}>
              {month}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Input
          id={`${id}-year`}
          aria-label={`${label}, year`}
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
