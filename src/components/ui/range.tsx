import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider"

export function Range({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <Slider
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(next)}
      min={min}
      max={max}
      step={step}
    >
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="font-mono text-xs text-mist tabular-nums">
          {display}
        </span>
      </div>
      <SliderControl className="mt-1.5 flex h-6 cursor-pointer items-center pointer-coarse:h-11">
        <SliderTrack className="relative h-1.5 w-full rounded-full bg-subtle">
          <SliderIndicator className="h-full rounded-full bg-teal" />
          <SliderThumb className="size-4 rounded-full border border-line bg-white shadow-card transition-transform duration-150 ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal data-dragging:scale-110 pointer-coarse:size-6" />
        </SliderTrack>
      </SliderControl>
    </Slider>
  )
}
