import { cn } from "cn"

/** faili's folded page, as a CV: a person, what they do in teal, a line about them. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-6 text-ink", className)}
    >
      <path
        d="M6.5 2.5h7.2L19 7.8v11.7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z"
        fill="currentColor"
      />
      <path d="M13.7 2.5V6a1.8 1.8 0 0 0 1.8 1.8H19" fill="var(--paper)" />
      <circle cx="9" cy="8.6" r="1.75" fill="var(--paper)" />
      <rect
        x="7.25"
        y="12.4"
        width="9"
        height="2.8"
        rx="1.4"
        fill="var(--teal)"
      />
      <rect
        x="7.25"
        y="17"
        width="5.5"
        height="1.4"
        rx="0.7"
        fill="var(--paper)"
      />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-1.5 text-ink">
      <Mark />
      <span className="text-[19px] font-semibold tracking-[-0.04em]">
        tedcraft<span className="text-teal-ink">cv</span>
      </span>
    </span>
  )
}
