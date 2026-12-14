import { expect, test } from "vitest"
import { makeBackup, newToDevice, readBackup } from "./backup"
import { TEMPLATE_IDS } from "./design"
import { newCv } from "./model"
import { PHOTO_BYTES } from "./photo"
import { SOLID_JPEG } from "./photo.test"
import { sampleCv } from "./samples"

const all = TEMPLATE_IDS.map(sampleCv)
const file = (value: unknown) => new File([JSON.stringify(value)], "b.json")
const backup = (cv: object) =>
  file({ app: "tedcraftcv", version: 1, cvs: [cv] })

test("every CV comes back word for word", async () => {
  const saved = makeBackup([...all, newCv()], new Date(2026, 0, 5))
  expect(saved.name).toBe("tedcraftcv-backup-2026-01-05.json")
  const back = await readBackup(saved)
  // The empty CV is left out.
  expect(back).toHaveLength(all.length)
  // Nothing in them counts as new, so nothing was lost or changed.
  expect(newToDevice(back, all)).toEqual([])
  expect(back[0].person).toEqual(all[0].person)
})

test("hidden tips stay hidden, and don't make a CV count as different", async () => {
  const cv = { ...all[0], dismissed: ["street: 1 Long Street"] }
  const back = await readBackup(makeBackup([cv]))
  expect(back[0].dismissed).toEqual(cv.dismissed)
  expect(newToDevice(back, [all[0]])).toEqual([])
})

test("a CV edited since the backup is kept, and the old one comes in beside it", async () => {
  const back = await readBackup(makeBackup([all[0]]))
  const edited = { ...all[0], person: { ...all[0].person, phone: "new" } }
  const added = newToDevice(back, [edited])
  expect(added).toHaveLength(1)
  expect(added[0].id).not.toBe(edited.id)
})

test.each([
  ["a photo or other file", new File(["\u0000\u0001"], "x.jpg")],
  ["someone else's JSON", file({ basics: { name: "Ana" } })],
  ["nothing", file(null)],
  ["a huge file", new File([" ".repeat(5_000_001)], "big.json")],
])("%s is not a backup", async (_, wrong) => {
  await expect(readBackup(wrong)).rejects.toThrow("isn't a tedcraftcv backup")
})

test("a backup from a newer version asks for a reload", async () => {
  const newer = file({ app: "tedcraftcv", version: 2, cvs: [] })
  await expect(readBackup(newer)).rejects.toThrow("Reload")
})

test.each([
  ["no person", { ...all[0], person: undefined }],
  ["a name that isn't text", { ...all[0], person: { fullName: { a: 1 } } }],
  ["an unknown section", { ...all[0], sections: [{ kind: "script" }] }],
  ["a colour that isn't one", { ...all[0], design: { accent: "url(x)" } }],
  ["a made-up layout", { ...all[0], design: { template: "constructor" } }],
  ["a size that isn't a number", { ...all[0], design: { size: "9" } }],
])("a backup with %s is refused whole", async (_, cv) => {
  await expect(readBackup(backup(cv))).rejects.toThrow("damaged")
})

test("only known fields get in, within their limits", async () => {
  const future = Date.now() + 1e12
  const [cv] = await readBackup(
    backup({
      ...all[0],
      id: "../../evil",
      extra: "<script>",
      updatedAt: future,
      design: { size: 4000 },
    })
  )
  expect(JSON.stringify(cv)).not.toMatch(/evil|script/)
  expect(cv.design.size).toBe(12)
  expect(cv.updatedAt).toBeLessThanOrEqual(Date.now())
})

test("a job advert comes back with its CV", async () => {
  const cv = { ...sampleCv("ledger"), advert: "Pastry chef wanted" }
  const [restored] = await readBackup(makeBackup([cv]))
  expect(restored.advert).toBe("Pastry chef wanted")
})

test("a photo comes back, and a bad one refuses the whole file", async () => {
  const cv = { ...sampleCv("placard"), photo: SOLID_JPEG }
  const [restored] = await readBackup(makeBackup([cv]))
  expect(restored.photo).toBe(SOLID_JPEG)
  await expect(
    readBackup(backup({ ...cv, photo: "data:image/svg+xml;base64,PHN2Zy8+" }))
  ).rejects.toThrow("damaged")
})

test("several CVs with large photos still fit in one backup", async () => {
  const bytes = new Uint8Array(PHOTO_BYTES)
  bytes[0] = 0xff
  bytes[1] = 0xd8
  bytes[2] = 0xff
  const photo = `data:image/jpeg;base64,${Buffer.from(bytes).toString("base64")}`
  const cvs = Array.from({ length: 20 }, () => ({ ...sampleCv("stub"), photo }))
  const saved = makeBackup(cvs)
  expect(saved.size).toBeLessThanOrEqual(5_000_000)
  const back = await readBackup(saved)
  expect(back).toHaveLength(20)
  expect(back.every((cv) => cv.photo === photo)).toBe(true)
})

test("a backup from before photos still opens", async () => {
  const { photo: _photo, ...without } = sampleCv("ledger")
  const [restored] = await readBackup(backup(without))
  expect(restored.photo).toBeUndefined()
})
