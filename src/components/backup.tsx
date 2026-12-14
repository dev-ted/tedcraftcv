import * as React from "react"
import { DownloadIcon, UploadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { BackupError, makeBackup, newToDevice, readBackup } from "@/cv/backup"
import type { Cv } from "@/cv/model"
import { listCvs, saveCvs } from "@/cv/store"
import { saveFile } from "@/lib/save-file"

export type BackupNews = { text: string; failed?: boolean }

const count = (n: number) => (n === 1 ? "1 CV" : `${n} CVs`)

async function restore(file: File): Promise<BackupNews> {
  const found = await readBackup(file)
  if (!found.length) return { text: "There are no CVs in this backup." }
  const added = newToDevice(found, await listCvs())
  await saveCvs(added)
  const here = found.length - added.length
  if (!added.length)
    return {
      text: "Everything in this backup is already here, so nothing changed.",
    }
  return {
    text: `${count(added.length)} restored.${here ? ` ${count(here)} already here.` : ""}`,
  }
}

/** Saves every CV to one file, and brings them back from it. */
export function BackupButtons({
  cvs,
  onNews,
}: {
  cvs: Cv[]
  onNews: (news: BackupNews) => void
}) {
  const input = React.useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-wrap gap-2">
      {cvs.length > 0 && (
        <Button
          variant="secondary"
          onClick={async () => {
            const file = makeBackup(cvs)
            try {
              // Read it back first: a backup that can't be restored is worse than none.
              await readBackup(file)
            } catch {
              onNews({
                failed: true,
                text: "The backup couldn't be made. Your CVs are still here. Download each one as a PDF or Word file to be safe.",
              })
              return
            }
            saveFile(file)
            onNews({
              text: "Backup downloaded. Anyone who opens that file can read your CVs, so keep it somewhere private.",
            })
          }}
        >
          <DownloadIcon aria-hidden />
          Back up
        </Button>
      )}
      <Button variant="secondary" onClick={() => input.current?.click()}>
        <UploadIcon aria-hidden />
        {cvs.length ? "Restore" : "Restore a backup"}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Backup file"
        onChange={async (event) => {
          const { files } = event.target
          const file = files?.[0]
          if (!file) return
          try {
            onNews(await restore(file))
          } catch (error) {
            onNews({
              failed: true,
              text:
                error instanceof BackupError
                  ? error.message
                  : "The backup couldn't be saved here. This browser's storage may be full. Nothing was changed.",
            })
          }
          // So that choosing the same file again still counts as a change.
          if (input.current) input.current.value = ""
        }}
      />
    </div>
  )
}
