import { expect, test } from "vitest"
import {
  cvHasContent,
  fileName,
  formatDates,
  move,
  newCv,
  newItem,
  toLines,
  toUrl,
} from "./model"

const none = { month: "", year: "" }

test("dates read naturally however much is filled in", () => {
  const from = { month: "3", year: "2024" }
  expect(formatDates({ from, to: none, current: true })).toBe(
    "Mar 2024 – Present"
  )
  expect(
    formatDates({ from: { month: "", year: "2019" }, to: from, current: false })
  ).toBe("2019 – Mar 2024")
  expect(formatDates({ from: none, to: from, current: false })).toBe("Mar 2024")
  expect(
    formatDates({ from: { month: "3", year: "" }, to: none, current: false })
  ).toBe("")
})

test("pasted bullets don't become double bullets", () => {
  expect(
    toLines("• Served 80 customers\n\n - Cashed up\nCo-ordinated")
  ).toEqual(["Served 80 customers", "Cashed up", "Co-ordinated"])
})

test("only web addresses become links", () => {
  expect(toUrl("example.co.za/me")).toBe("https://example.co.za/me")
  expect(toUrl("http://example.com")).toBe("http://example.com")
  expect(toUrl("javascript:alert(1)")).toBeUndefined()
  expect(toUrl("data:text/html,x.y")).toBeUndefined()
  expect(toUrl("ask me")).toBeUndefined()
})

test("file names keep accents and lose anything unsafe", () => {
  const cv = newCv()
  expect(fileName(cv, "pdf")).toBe("CV.pdf")
  cv.person.fullName = " Ṱhohoyanḓou / O'Brien: "
  expect(fileName(cv, "pdf")).toBe("Ṱhohoyanḓou-O-Brien-CV.pdf")
})

test("an opened but empty entry doesn't count as content", () => {
  const cv = newCv()
  const work = cv.sections[1]
  if (work.kind !== "entries") throw new Error("expected entries")
  work.items.push(newItem("entries"))
  expect(cvHasContent(cv)).toBe(false)
  work.items[0].from.year = "2020"
  expect(cvHasContent(cv)).toBe(true)
})

test("moving past either end changes nothing", () => {
  const list = [1, 2, 3]
  expect(move(list, 0, -1)).toBe(list)
  expect(move(list, 2, 1)).toBe(list)
  expect(move(list, 0, 1)).toEqual([2, 1, 3])
})
