import * as React from "react"
import { toast } from "@/components/ui/toaster"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { FileUpIcon } from "lucide-react"
import { cn } from "cn"
import { Review } from "@/components/import/review"
import { Button } from "@/components/ui/button"
import { saveCvs } from "@/cv/store"
import { ImportError, readOldCv, sortText } from "@/import/read"
import { toCv } from "@/import/sort"
import type { Draft } from "@/import/sort"

export const Route = createFileRoute("/app/_shell/import")({
  head: () => ({ meta: [{ title: "Bring in a CV | tedcraftcv" }] }),
  component: Import,
})

const title =
  "text-[32px] leading-tight font-semibold tracking-[-0.04em] outline-none sm:text-[40px]"

function Import() {
  const navigate = useNavigate()
  const [draft, setDraft] = React.useState<Draft>()
  const [status, setStatus] = React.useState<"idle" | "reading">("idle")
  const [problem, setProblem] = React.useState("")

  const read = async (get: () => Draft | Promise<Draft>) => {
    setStatus("reading")
    setProblem("")
    try {
      setDraft(await get())
      window.scrollTo(0, 0)
    } catch (error) {
      setProblem(
        error instanceof ImportError
          ? error.message
          : "This couldn't be read. Try the Word file, or paste the text."
      )
    }
    setStatus("idle")
  }

  if (!draft)
    return (
      <>
        <h1 className={title}>Bring in a CV you have</h1>
        <p className="mt-1 max-w-[60ch] text-mist sm:text-lg">
          It stays on your phone or computer. You check what we found before it
          becomes a new CV.
        </p>
        <Choose
          isReading={status === "reading"}
          problem={problem}
          onFile={(file) => read(() => readOldCv(file))}
          onText={(text) => read(() => sortText(text))}
        />
      </>
    )

  return (
    <Review
      draft={draft}
      onChange={setDraft}
      titleClass={title}
      onAgain={() => setDraft(undefined)}
      onUse={async () => {
        const cv = toCv(draft)
        await saveCvs([cv])
        await navigate({ to: "/app/$id", params: { id: cv.id } })
        toast.success("Your CV is in. Check it over, then make it yours.")
      }}
    />
  )
}

function Choose({
  isReading,
  problem,
  onFile,
  onText,
}: {
  isReading: boolean
  problem: string
  onFile: (file: File) => void
  onText: (text: string) => void
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const [text, setText] = React.useState("")
  const [isOver, setIsOver] = React.useState(false)

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
      <div>
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setIsOver(true)
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={(event) => {
            event.preventDefault()
            setIsOver(false)
            const file = event.dataTransfer.files.item(0)
            if (file && !isReading) onFile(file)
          }}
          className={cn(
            "flex min-h-72 flex-col items-center justify-center rounded-[24px] border-2 border-dashed px-6 py-10 text-center transition-colors",
            isOver ? "border-teal bg-teal/10" : "border-line"
          )}
        >
          <FileUpIcon
            aria-hidden
            className="size-9 text-teal-ink"
            strokeWidth={1.5}
          />
          <Button
            size="lg"
            className="mt-5"
            focusableWhenDisabled
            disabled={isReading}
            onClick={() => input.current?.click()}
          >
            {isReading ? "Reading your CV…" : "Choose a file"}
          </Button>
          <p className="mt-3 text-mist">
            PDF, Word (.docx) or text. Photos stay behind.
            <span className="max-lg:hidden"> You can drop it here too.</span>
          </p>
          <input
            ref={input}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            hidden
            aria-label="Your old CV"
            onChange={(event) => {
              const file = event.target.files?.item(0)
              if (file) onFile(file)
              // So that choosing the same file again still counts as a change.
              event.target.value = ""
            }}
          />
        </div>
        <p role="alert" className="text-danger not-empty:mt-4">
          {problem}
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          onText(text)
        }}
      >
        <label htmlFor="old-text" className="font-semibold">
          Or paste the words
        </label>
        <p id="old-text-hint" className="mt-0.5 mb-3 text-mist">
          From an email, a website or a file we can't open.
        </p>
        <textarea
          autoComplete="off"
          id="old-text"
          aria-describedby="old-text-hint"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="field min-h-44 resize-y leading-relaxed"
        />
        <Button
          type="submit"
          variant="secondary"
          className="mt-3"
          focusableWhenDisabled
          disabled={isReading || !text.trim()}
        >
          Sort this text
        </Button>
      </form>
    </div>
  )
}
