import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { TemplateId } from "@/cv/design"
import type { Person } from "@/cv/model"
import { LockedError, createCv } from "@/cv/store"

/** Starts a CV and opens it. `problem` is something to show if that fails. */
export function useStart() {
  const navigate = useNavigate()
  const [failed, setFailed] = React.useState(false)

  const start = async (template: TemplateId, person?: Partial<Person>) => {
    try {
      const { id } = await createCv(template, person)
      await navigate({ to: "/app/$id", params: { id } })
    } catch (error) {
      if (error instanceof LockedError) await navigate({ to: "/app" })
      else setFailed(true)
    }
  }

  const problem = failed && (
    <p role="alert" className="text-danger">
      This browser won't let us save your CV. If you're in a private window,
      open this page in a normal one and try again.
    </p>
  )
  return { start, problem }
}
