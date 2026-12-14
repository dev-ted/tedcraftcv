import { toLine } from "@/import/line"
import { printedText } from "./clean"
import type { Cv } from "./model"

/*
 * Compares a job advert with a CV, line by line, with plain rules. There is no
 * list of jobs or skills: anything left after everyday words are taken out is
 * what the advert is about. It's a guess, so:
 *  - The advert's own lines are shown, with the words marked, for a person to judge.
 *  - Every line ends up in one of the three groups. None is dropped unseen.
 *  - No score. Nobody outside an employer knows how a CV is ranked.
 */

/** More than any advert, and little enough to compare on every change. */
export const LONGEST_ADVERT = 20_000

export type Piece = { text: string; isMissing: boolean }
export type Comparison = {
  /** Lines asking for something the CV doesn't mention. */
  missing: Piece[][]
  /** Lines the CV already speaks to, mostly or fully. */
  covered: Piece[][]
  /** The company, pay, how to apply, and lines only everyday words. */
  unchecked: string[]
}

const list = (words: string) => words.trim().split(/\s+/)

/** Past tenses and spellings the endings below can't bring together. */
const SAME_WORD = new Map(
  [
    "sell sold sale sales",
    "teach taught",
    "lead led",
    "drive drove driven",
    "build built",
    "write wrote written",
    "run ran",
    "keep kept",
    "buy bought",
    "grow grew grown",
    "maintain maintenance",
    "analyse analysis analytical analyst analytics",
    "licence licensed licensing license licenses",
    "center centre",
    "child children",
    "customer client clients customers",
    "phone telephone telephonic",
    // These would otherwise shrink to customer and nurse.
    "customs customs",
    "nursery nursery nurseries",
  ].flatMap((group) => {
    const [first, ...rest] = group.split(" ")
    return rest.map((word): [string, string] => [word, first])
  })
)

const INFLECTIONS = list("ings ing ied ies ed es s e")
const ENDINGS = list(`
  isation ation ator ement ment ance ancy ant ist ician ical ian ic ion ing er or
  ity ive ally al ly y is at
`)
/** The least that must be left, so that heat isn't cut down to he. */
const leaves = (word: string, ending: string, least: number) =>
  word.endsWith(ending) && word.length - ending.length >= least

/** Brings the forms of a word together: manage, managed, manager, management. */
export function stem(word: string) {
  const plain = word
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]\p{L}*$/u, "")
  if (SAME_WORD.get(plain) === plain || /\d/.test(plain)) return plain
  let root = (SAME_WORD.get(plain) ?? plain)
    .replace(/z/g, "s")
    .replace(/our/g, "or")
  for (const endings of [INFLECTIONS, ...Array<string[]>(3).fill(ENDINGS)]) {
    const ending = endings.find((end) =>
      leaves(root, end, /^(?:is|at|.{4,})$/.test(end) ? 4 : 3)
    )
    if (ending) root = root.slice(0, -ending.length)
  }
  return root.replace(/(\p{L})\1$/u, "$1")
}

/** Words that say nothing about a particular job, in English and Afrikaans. */
const EVERYDAY = new Set(
  list(`
  a about above across after all also am an and any are as at back be because
  been before being below between both but by can could did do does doing done
  down during each either etc even every few for from get give go had has have
  having he her here his how i if in into is it its just least less like made
  make many may me more most much must my no nor not of off often on once one
  only or other others our out over own per plus same shall she should so some
  such than that the their them then there these they this those through to too
  under until up upon us use used using very via was way we well were what when
  where which while who whom whose why will with within without would yet you
  your yours yourself e.g i.e eg ie two three four five six seven eight nine ten

  ability able achieve across activity active ad additional adequate adhere
  advantage advantageous advert advise age alike allocated alone along
  applicable applicant application apply appointed appointment appropriate area
  around arise asap aspect assigned assist attention attitude attract
  attribute available based basic basis become begin behalf believe beneficial
  benefit best better bonus bring broad busy calm candidate capable capacity
  career carry case centred certain challenge challenging characteristic check
  chance choose clear clearly close come comfortable commit committed
  commitment communicate communication company competence competencies competent
  complete comply compliance concept condition confident confidently conduct
  consider considered consistent constantly contact contract contribute cope
  correct could criteria cross culture current currently daily date day days
  deadline deal dedicated degree deliver demonstrate demonstrable depend
  deputise desirable desired detail detailed develop development different
  diligent diploma direct discipline diverse duty dynamic
  each easy exp fluency fluent hire hiring lovely liaise min needed
  needing present presenting urgently yrs accurate keep hello hi dear bonus
  equipment comfortable vacancy
  ease easily educated education effective effectively effectiveness
  efficient efficiently effort employ employee employer employment enable
  encourage energetic energy enjoy ensure enthusiasm enthusiastic entire
  environment equal equivalent essential establish ethic every everyday
  everyone exact excellent exceptional excited existing expect expected
  experience experienced expertise extensive extra eye face fast feel field find
  first fit fitness flexible flexibility focus focused follow following form
  formal friendly full fulltime function functional future gain general good
  goals great ground grow growing growth guide hands happy hard hardworking
  help high highly holder honest honesty hour hours idea ideal ideally identify
  immediate immediately impact implement important improve include including
  inclusive independent independently individual industry inform information
  initiative innovative integrity interest interested interpersonal involve
  item job join keen key kind know knowledge large largest lead leader
  leadership learn learning level life literate literacy live local long look
  looking love low main major maintain manage management manager manner
  mandatory matter maximum mean meaningful medium meet member mindset minimum
  minute month monthly motivate motivated move multiple multitask mutual nature
  necessary need new nice night offer ongoing open operate operation operational
  opportunity optimal order organise organisation organisational organised
  orientated oriented others outcome outgoing outstanding overall own pace
  paced part participate particular party passion passionate patience patient-
  people perform performance period permanent person personal personality
  physically pivotal place play player please position positive possess possible
  post practical practice practise preferable preferably preference preferred
  presentable pressure previous prepare prior prioritise priority proactive
  problem procedure process professional professionalism proficiency proficient
  profile progress promote proper proven provide pro purpose qualification
  qualified qualify quality quick quickly range rapid read ready real
  reasonable recent recognised recommended record regular regularly related
  relation relationship relevant reliable reliability reliant report require
  required requirement resilience resilient resource respect respectful respond
  response responsible responsibility result right role routine run schedule
  seek self sense serve set several share shift short show similar skill skilled
  small smooth smoothly solid solution solve solving sound speak specific
  spirit spoken standard start starter stakeholder stay step strong structure
  style submit success successful successfully suitable suitably support
  supporting supportive sure take talented target task team teamwork thing
  think thorough thoroughly thrive time timeline timely timeous today together
  top total track train trained training treat trustworthy turn type
  understand understanding unit update upkeep urgent valid value valued varied
  various variety verbal vibrant view visit want warm week weekly weekend
  wanted certificate welcome wide will willing willingness wish word work worker working workload
  workplace world write written year years young

  microsoft ms email phone limited end last status description summary awarded invite
  invites

  aan al as baie by daar dat deur die dit een en gaan gebruik gee goeie goed
  hier het hoe hulle in is jaar jou julle kan kandidaat kennis kom maak maar
  met minimum moet na nie nog of om ondervinding ons onder oor op ook se sal
  self sluit soek soos sterk te toepaslike tot uit uitstekende vaardig
  vaardighede van vanaf vereis vereiste verwante vir voor wat wees werk
  werkende werksondervinding wie word
`).map(stem)
)

/** A number or letter that only means something after its word: Grade 12, Code B. */
const LABEL =
  /^(?:grade|graad|code|kode|level|nqf|class|stage|phase|part|type)$/i

const WORD =
  /[\p{L}\p{M}\p{N}]+(?:['’]\p{L}+)?(?:\+\+|#)?|[^\p{L}\p{M}\p{N}]+/gu

type Word = { text: string; key?: string; isName?: boolean }

/** A line cut into words and the gaps between them, with a key on those that matter. */
function wordsOf(line: string): Word[] {
  const tokens = line.match(WORD) ?? []
  const isAllCapitals = !/\p{Ll}/u.test(line)
  const isTitleCase =
    tokens.filter((t) => /^\p{Lu}/u.test(t)).length >
    tokens.filter((t) => /^\p{Ll}{4,}/u.test(t)).length
  const words: Word[] = []
  for (let i = 0; i < tokens.length; i++) {
    const text = tokens[i]
    if (!/^[\p{L}\p{N}]/u.test(text)) {
      words.push({ text })
      continue
    }
    const value = tokens.at(i + 2) ?? ""
    if (
      LABEL.test(text) &&
      tokens[i + 1] === " " &&
      /^(?:\p{L}{0,2}\d{1,3}|\p{Lu}\d?)$/u.test(value)
    ) {
      words.push({
        text: `${text} ${value}`,
        key: `${stem(text)} ${value.toLowerCase()}`,
        isName: true,
      })
      i += 2
      continue
    }
    const key = stem(text)
    const isCode = /\p{Lu}.*\p{Lu}|\p{L}\d|[+#]$/u.test(text)
    const matters =
      (text.length > 2 || isCode) &&
      !/^\d/.test(text) &&
      ((isCode && key !== "ms") || !EVERYDAY.has(key))
    words.push({
      text,
      key: matters ? key : undefined,
      isName:
        (isCode && !isAllCapitals) ||
        (!isTitleCase && i > 0 && /^\p{Lu}/u.test(text)),
    })
  }
  return words
}

/** Different words for one thing, wherever the job is. */
const SAME_THING = [
  ["matric", "grade 12", "graad 12", "national senior certificate"],
  ["hr", "human resources"],
  ["pdp", "prdp", "professional driving permit"],
]

const keysOf = (text: string) =>
  text
    .split("\n")
    .flatMap((line) =>
      wordsOf(line).flatMap(({ text: word, key }) =>
        key ? [key] : /^[\p{L}\p{N}]/u.test(word) ? [stem(word)] : []
      )
    )

/** "Registered Nurse (RN)" says that the two are the same. */
function shortNames(text: string) {
  return [
    ...text.matchAll(
      /(?<![\p{L}'’&-])((?:[\p{L}'’&-]{1,40} ){1,8})\((\p{Lu}[\p{L}&]{1,7})\)/gu
    ),
  ].flatMap(([, before, short]) => {
    const words = before.trim().split(" ")
    const letters = [...short.toLowerCase()].filter((c) => c !== "&")
    const long: string[] = []
    while (letters.length && words.length) {
      const word = words.pop()!
      if (word.toLowerCase().startsWith(letters.at(-1)!)) letters.pop()
      else if (!/^(?:and|of|the|for|in|&)$/i.test(word)) return []
      long.unshift(word)
    }
    return letters.length ? [] : [[short, long.join(" ")]]
  })
}

function mentionedIn(cvText: string, advert: string) {
  const mentioned = new Set(keysOf(cvText))
  for (const group of [
    ...SAME_THING,
    ...shortNames(advert),
    ...shortNames(cvText),
  ]) {
    const names = group.map(keysOf)
    if (names.some((keys) => keys.every((key) => mentioned.has(key))))
      names.flat().forEach((key) => mentioned.add(key))
  }
  return mentioned
}

type Zone = "asks" | "skip"

const SKIP_HEADING =
  /\b(?:about (?:us|the (?:company|organi[sz]ation|employer|business|school))|who we are|our (?:company|story|values|culture)|(?:what )?we offer|what you(?:['’]ll| will) get|benefits|perks|salary|remuneration|package|rewards?|compensation|how to apply|to apply|application (?:process|instructions|procedure)|applying|closing|equal opportunit|employment equity|disclaimer|privacy|popia?|contact|enquir|voordele|aansoek)/i
const ASK_HEADING =
  /\b(?:require\w*|qualif\w*|experience|skills?|you (?:have|are|bring|need|will)|you['’]ll|must.haves?|nice to have|essential|desirable|advantage\w*|profile|looking for|criteria|compet\w*|knowledge|attributes|person spec\w*|education|dut(?:y|ies)|responsibilit\w*|role|tasks?|purpose|job (?:description|spec\w*|summary)|day.to.day|vereistes?|kwalifikasies?|pligte|verantwoordelikhede)\b/i

/** "Location: Cape Town" and other facts of the job. */
const FACT =
  /^(?:location|company|employer|recruiter|job (?:type|ref\w*|location|category)|type|contract(?: type)?|posted|start(?:ing)?(?: date)?|hours|working hours|ref\w*|date|department|area|region|province|city|town|industry|sector|salary|rate|pay|package|remuneration|vacanc\w*|positions?|number of posts?|centre|employment type|reports? to|plek|salaris)\b[^:]{0,20}:/i
const NOT_AN_ASK =
  /\S@\S|(?:\+\d{2} ?|\b0)\d{2}[ -]?\d{3}[ -]?\d{4}\b|https?:|www\.|\bclosing date\b|\bsalar(?:y|is)\b|\bmarket.related\b|[R$£€]\s?\d[\d ,.]*k?\b.{0,25}\b(?:per|p\/?[mha]|monthly|annum|month|hour|ctc)\b|\b(?:to apply|apply (?:now|online|via|by|before|at|with|through|here|today)|how to apply|only short.?listed|applications? (?:must|should|will|close|to|received)|send (?:us )?(?:your|a) (?:cv|resume)|(?:your|a|updated|detailed) (?:cv|resume)\b|equal opportunity|whatsapp|no agencies|we regret|unsuccessful|do not hear|not hear from|without regard|regardless of|don['’]t hear)/i
/** A sentence about the employer and not the person. */
const COMPANY = /^(?:we|our|join|at [A-Z]|with over|founded|established)\b/i
const IS_ASKING =
  /\b(?:looking for|seek\w*|requires?|needs?|must|you|(?:candidate|applicant|person)s? will)\b/i

/** Cuts pasted text into the things it says, one to a line. */
function toStatements(advert: string) {
  const lines = advert
    .slice(0, LONGEST_ADVERT)
    .replace(/\r\n?/g, "\n")
    .replace(/(\S)[^\S\n]*[•●▪◦·][^\S\n]+/g, "$1\n• ")
    .split("\n")
    .map((text) =>
      toLine({ text: text.replace(/^\s*(?:\*|\(?\d{1,2}[.)]\s)\s*/, "• ") })
    )
    .filter(({ text }) => /[\p{L}\p{N}]/u.test(text))
  // Text copied from a PDF is broken in the middle of its sentences.
  const whole: typeof lines = []
  for (const line of lines) {
    const last = whole.at(-1)
    if (
      last &&
      !line.bullet &&
      last.text.length > 55 &&
      /[^.:;!?]$/.test(last.text) &&
      /^\p{Ll}/u.test(line.text)
    )
      last.text += ` ${line.text}`
    else whole.push({ ...line })
  }
  return whole.flatMap(({ text, bullet }) =>
    text
      .replace(/\t/g, " ")
      .split(/(?<=[^.\s]{2}[.!?;])\s+(?=[\p{Lu}\p{N}])/u)
      .map((part) => ({ text: part.trim(), bullet }))
  )
}

const onlyEveryday = (text: string) => wordsOf(text).every(({ key }) => !key)

/** The zone a heading starts, and any words on its line that aren't heading. */
function readHeading(text: string, bullet?: boolean) {
  const [, head, rest] = /^([^:]{2,60}):\s*(.*)$/.exec(text) ?? []
  const isShort = (words: string) => words.split(" ").length <= 8
  const title = head || text
  if (bullet || !isShort(title) || FACT.test(text)) return
  const zone: Zone = SKIP_HEADING.test(title) ? "skip" : "asks"
  if (!head) {
    // With no colon, only a line that is all heading counts as one.
    if (/[.!;,]$/.test(text)) return
    if (zone === "asks" && !(ASK_HEADING.test(text) && onlyEveryday(text)))
      return
    return { zone, rest: "" }
  }
  if (rest && !SKIP_HEADING.test(head) && !ASK_HEADING.test(head)) return
  return { zone, rest }
}

export function compareAdvert(cv: Cv, advert: string): Comparison {
  const mentioned = mentionedIn(printedText(cv), advert)
  const result: Comparison = { missing: [], covered: [], unchecked: [] }
  const statements = toStatements(advert)
  const hasHeadings = statements.some(
    ({ text, bullet }) => readHeading(text, bullet)?.zone === "asks"
  )
  let zone: Zone | "intro" = hasHeadings ? "intro" : "asks"

  statements.forEach(({ text: whole, bullet }, i) => {
    let text = whole
    const heading = readHeading(text, bullet)
    // A first line is the job, such as Experience Designer, unless it has a colon.
    if (heading && (i > 0 || text.includes(":"))) {
      zone = heading.zone
      if (!heading.rest) return
      text = heading.rest
    }
    const isAsking = IS_ASKING.test(text)
    if (
      FACT.test(text) ||
      NOT_AN_ASK.test(text) ||
      zone === "skip" ||
      (zone === "intro" &&
        i > 0 &&
        !bullet &&
        (text.length > 60 || /[.!]$/.test(text)) &&
        !isAsking) ||
      (COMPANY.test(text) && !isAsking)
    ) {
      result.unchecked.push(text)
      return
    }
    const words = wordsOf(text)
    const wanted = words.filter(({ key }) => key)
    if (!wanted.length) {
      result.unchecked.push(text)
      return
    }
    const isLacking = ({ key }: Word) =>
      key !== undefined && !mentioned.has(key)
    const lacking = wanted.filter(isLacking)
    const pieces = words.map((word) => ({
      text: word.text,
      isMissing: isLacking(word),
    }))
    const isMissing =
      lacking.some(({ isName }) => isName) ||
      lacking.length * 2 >= wanted.length
    result[lacking.length && isMissing ? "missing" : "covered"].push(
      joinPieces(pieces)
    )
  })
  return result
}

/** Missing words side by side are marked as one. */
function joinPieces(pieces: Piece[]) {
  const joined: Piece[] = []
  pieces.forEach((piece, i) => {
    const isMissing =
      piece.isMissing ||
      (/^[ /&-]$/.test(piece.text) &&
        joined.at(-1)?.isMissing === true &&
        pieces.at(i + 1)?.isMissing === true)
    const last = joined.at(-1)
    if (last?.isMissing === isMissing) last.text += piece.text
    else joined.push({ text: piece.text, isMissing })
  })
  return joined
}
