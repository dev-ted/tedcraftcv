import * as React from "react"
import { templateImage } from "@/components/template-gallery"
import strips from "./strips.json"

/** The layouts the homepage can cut into strips. A newer id is not in here. */
export type HomeId = keyof typeof strips
export const HOME_IDS = Object.keys(strips) as HomeId[]

/** Always the same scatter, so the server and the browser draw the same one. */
const chance = (i: number, salt: number) => {
  const n = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return n - Math.floor(n)
}

/** Milliseconds between one strip setting off and the next. */
const STAGGER = 30

/** A ruled line is too thin to fly. It is drawn across once its turn comes. */
const isRule = ([, , w, h]: number[]) => h < 62 && w > 2000

/** Where a strip lies before it is called in, measured from its place on the page. */
function loose([x, y, w, h]: number[], i: number) {
  const side = i % 2 ? -1 : 1
  // Percent of the page's width. The page is 141.4 tall on that scale.
  const centre = 50 + side * (54 + w / 360 + chance(i, 1) * 24)
  const middle = 10 + chance(i, 2) * 42
  return {
    "--x": (centre - (x + w / 2) / 100).toFixed(2),
    "--y": (middle - ((y + h / 2) / 100) * 1.414).toFixed(2),
    "--r": ((chance(i, 3) - 0.5) * (84 - w / 180)).toFixed(1),
  }
}

/** One printed line, cut out of the picture of the page. */
function cut([x, y, w, h]: number[], image: string): React.CSSProperties {
  const at = (from: number, size: number) =>
    size === 10000 ? 0 : (from / (10000 - size)) * 100
  return {
    left: `${x / 100}%`,
    top: `${y / 100}%`,
    width: `${w / 100}%`,
    height: `${h / 100}%`,
    backgroundImage: `url(${image})`,
    backgroundSize: `${1e6 / w}% ${1e6 / h}%`,
    backgroundPosition: `${at(x, w)}% ${at(y, h)}%`,
  }
}

/**
 * An example CV in strips. They start out scattered, and each flies to its
 * place as its line is scrolled up the screen. `whole` calls all of them in.
 */
export function CutPage({
  template,
  whole,
}: {
  template: HomeId
  whole: boolean
}) {
  const page = React.useRef<HTMLDivElement>(null)
  const isWhole = React.useEffectEvent(() => whole)
  const wake = React.useRef(() => {})
  const image = templateImage(template)

  React.useEffect(() => {
    const root = page.current
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const pieces = [...root.children].map((node, i) => ({
      node: node as HTMLElement,
      y: (strips[template][i][1] + strips[template][i][3] / 2) / 10000,
      // 1 is out among the others, 0 is in its place on the page.
      away: 1,
      speed: 0,
    }))
    let pointer: { x: number; y: number } | undefined
    let frame = 0
    let before = 0
    let started = 0

    const step = (now: DOMHighResTimeStamp) => {
      const seconds = Math.min((now - before) / 1000, 1 / 30)
      before = now
      started ||= now
      const { top, height, left, width } = root.getBoundingClientRect()
      const screen = window.innerHeight
      const breeze =
        pointer && pointer.x > left && pointer.x < left + width
          ? pointer.y
          : undefined
      // Until the last one has set off, there is always more to draw.
      const moving = new Set<number>()

      pieces.forEach((piece, i) => {
        const line = top + piece.y * height
        let goal = isWhole()
          ? 0
          : Math.min(1, Math.max(0, (line - screen * 0.84) / (screen * 0.28)))
        // Lines near the mouse lift a little, like paper in a draught.
        if (breeze !== undefined && goal === 0)
          goal = 0.045 * Math.max(0, 1 - Math.abs(line - breeze) / 70)
        // They leave one after another, not all at once.
        if (now - started < i * STAGGER) goal = 1

        // A spring that never overshoots, so a line doesn't cross its neighbour.
        const pull = 7.5
        piece.speed +=
          (pull * pull * (goal - piece.away) - 2 * pull * piece.speed) * seconds
        piece.away += piece.speed * seconds
        if (
          Math.abs(goal - piece.away) < 0.0005 &&
          Math.abs(piece.speed) < 0.002
        ) {
          piece.away = goal
          piece.speed = 0
        } else moving.add(i)
        piece.node.style.setProperty("--away", piece.away.toFixed(4))
        piece.node.toggleAttribute("data-loose", piece.away > 0.012)
      })
      frame =
        moving.size || now - started < pieces.length * STAGGER
          ? requestAnimationFrame(step)
          : 0
    }
    const run = () => {
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(step)
    }
    const blow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      pointer = { x: event.clientX, y: event.clientY }
      run()
    }

    const closed = new AbortController()
    const { signal } = closed
    const picture = new Image()
    picture.src = image
    void picture
      .decode()
      .catch(() => {})
      .then(() => {
        if (signal.aborted) return
        wake.current = run
        window.addEventListener("scroll", run, { passive: true, signal })
        window.addEventListener("resize", run, { signal })
        window.addEventListener("pointermove", blow, { passive: true, signal })
        run()
      })
    return () => {
      closed.abort()
      wake.current = () => {}
      cancelAnimationFrame(frame)
    }
  }, [template, image])

  React.useEffect(() => wake.current(), [whole])

  return (
    <div ref={page} className="absolute inset-0">
      {strips[template].map((strip, i) => (
        <span
          key={i}
          data-loose=""
          className={isRule(strip) ? "rule" : "strip"}
          style={{ ...cut(strip, image), ...loose(strip, i) }}
        />
      ))}
    </div>
  )
}
