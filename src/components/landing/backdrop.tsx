/** The teal light faili also sits in. Transform only, so it stays off the main thread. */
export function HeroBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 -top-[72px] -z-10 h-[min(1100px,100svh+200px)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
    >
      <div className="absolute inset-0 opacity-50 blur-[90px] dark:opacity-25">
        <span className="absolute top-[-6%] right-[2%] size-[44vw] max-w-[640px] animate-[drift-b_26s_var(--ease-in-out)_infinite_alternate] rounded-full bg-teal/60" />
        <span className="absolute top-[38%] left-[-6%] size-[30vw] max-w-[460px] animate-[drift-a_22s_var(--ease-in-out)_infinite_alternate] rounded-full bg-[color-mix(in_oklab,var(--teal)_45%,white)] dark:bg-teal/40" />
      </div>
    </div>
  )
}

/** The same light standing still behind a panel. Fills its positioned parent. */
export function Mesh() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 opacity-80 blur-[70px] dark:opacity-35">
        <span className="absolute -top-1/4 -left-[10%] size-[60%] rounded-full bg-teal/55" />
        <span className="absolute top-[30%] -right-[15%] size-[55%] rounded-full bg-[color-mix(in_oklab,var(--teal)_40%,white)] dark:bg-teal-ink/60" />
        <span className="absolute -bottom-1/3 left-[30%] size-[50%] rounded-full bg-coral/25" />
      </div>
    </div>
  )
}
