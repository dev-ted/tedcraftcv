import { newCv, newItem, newSection } from "./model"
import type { Cv, Person, Preset } from "./model"
import type { TemplateId } from "./design"

// Invented people, one for each template, from deliberately different kinds of
// work. They are what a template shows until somebody starts typing.

type Dated = [title: string, place: string, dates: string, details?: string[]]
type Part =
  | { profile: string }
  | { list: string; items: string[] }
  | { entries: string; topic?: Preset["topic"]; items: Dated[] }
  | { licences: string; items: [string, string, string, string][] }

/** "3/2021-" is March 2021 to now, "2014-2017" is years only. */
function dates(text: string) {
  const [from, to] = text.split("-").map((part) => {
    const [a, b] = part.split("/")
    return b ? { month: a, year: b } : { month: "", year: a }
  })
  return { from, to, current: text.endsWith("-") }
}

function toSection(part: Part) {
  if ("profile" in part) {
    const section = newSection({ title: "Profile", kind: "text" })
    return { ...section, body: part.profile } as typeof section
  }
  if ("list" in part) {
    const section = newSection({ title: part.list, kind: "list" })
    return { ...section, body: part.items.join("\n") } as typeof section
  }
  if ("licences" in part) {
    const section = newSection({ title: part.licences, kind: "credentials" })
    if (section.kind === "credentials")
      section.items = part.items.map(([name, issuer, number, expires]) => ({
        ...newItem("credentials"),
        name,
        issuer,
        number,
        expires,
      }))
    return section
  }
  const section = newSection({
    title: part.entries,
    kind: "entries",
    topic: part.topic,
  })
  if (section.kind === "entries")
    section.items = part.items.map(([title, place, when, details = []]) => ({
      ...newItem("entries"),
      title,
      place,
      ...dates(when),
      details: details.join("\n"),
    }))
  return section
}

type Sample = { person: Partial<Person>; parts: Part[] }

const SAMPLES: Record<TemplateId, Sample> = {
  ledger: {
    person: {
      fullName: "Naledi Mokoena",
      headline: "Pastry chef",
      phone: "+27 82 555 0143",
      email: "naledi.mokoena@example.com",
      location: "Howick, KwaZulu-Natal",
    },
    parts: [
      {
        profile:
          "Pastry chef with nine years in hotel and bakery kitchens. I run the early shift, train juniors and keep waste low. Looking for a head pastry role with room to write the menu.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Pastry chef",
            "Umngeni Hotel, Howick",
            "3/2021-",
            [
              "Bake 400 croissants a day for two restaurants and a café",
              "Cut weekly butter waste from 9 kg to 2 kg by changing the fold schedule",
              "Trained six juniors; two now run their own sections",
            ],
          ],
          [
            "Baker",
            "Midlands Bread Co., Nottingham Road",
            "6/2017-2/2021",
            [
              "Mixed, shaped and baked 250 sourdough loaves a night with one assistant",
              "Wrote the recipe cards the bakery still works from",
            ],
          ],
          [
            "Kitchen assistant",
            "The Old Mill, Hilton",
            "1/2015-5/2017",
            ["Started on dishes and moved to the pastry bench within a year"],
          ],
        ],
      },
      {
        entries: "Education",
        topic: "study",
        items: [
          [
            "Diploma in Patisserie",
            "Capsicum Culinary Studio, Durban",
            "2014-2015",
          ],
        ],
      },
      {
        list: "Skills",
        items: [
          "Laminated doughs",
          "Sugar and chocolate work",
          "Plated desserts",
          "Costing and ordering",
          "Stock control",
          "Staff training",
        ],
      },
      {
        licences: "Certificates",
        items: [["Food safety, level 3", "City & Guilds", "", "2028"]],
      },
    ],
  },
  banner: {
    person: {
      fullName: "Johan Pretorius",
      headline: "Industrial electrician",
      phone: "+27 72 555 0118",
      email: "johan.pretorius@example.com",
      location: "Rustenburg",
    },
    parts: [
      {
        profile:
          "Red Seal electrician with twelve years on mines and processing plants. Fault-finding on medium-voltage motors, PLC panels and standby power. Available for shift and shutdown work.",
      },
      {
        licences: "Trade papers and licences",
        items: [
          ["Red Seal, Electrician", "QCTO", "RS 0455821", ""],
          ["Wireman's licence, three phase", "Dept of Labour", "IE 10994", ""],
          ["Driver's licence", "Code EC, with PrDP", "", "2028"],
        ],
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Shift electrician",
            "Bokfontein Platinum, Rustenburg",
            "8/2019-",
            [
              "Keep 64 conveyor motors running across three shafts",
              "Brought average fault time down from 70 to 45 minutes by labelling every panel",
              "Lead a team of four during yearly shutdowns",
            ],
          ],
          [
            "Maintenance electrician",
            "Highveld Cement, Lichtenburg",
            "2/2014-7/2019",
            [
              "Rewired the packing line's control panels over two weekends with no lost shifts",
              "Serviced 22 motors a month to a planned schedule",
            ],
          ],
        ],
      },
      {
        list: "What I work on",
        items: [
          "MV motors and starters",
          "Siemens S7 PLCs",
          "Standby generators",
          "Lockout and tagout",
          "Cable jointing",
          "Thermal imaging",
        ],
      },
      {
        entries: "Training",
        topic: "study",
        items: [
          [
            "N4 Electrical Engineering",
            "Orbit TVET College, Brits",
            "2011-2013",
          ],
        ],
      },
    ],
  },
  register: {
    person: {
      fullName: "Thandiwe Nkosi",
      headline: "Foundation phase teacher",
      phone: "+27 83 555 0160",
      email: "thandiwe.nkosi@example.com",
      location: "Polokwane",
    },
    parts: [
      {
        profile:
          "Grade 2 teacher with eleven years in public schools, teaching in Sepedi and English. I specialise in early reading, and in classes of forty or more.",
      },
      {
        licences: "Registration",
        items: [
          ["South African Council for Educators", "Full", "SACE 1184402", ""],
        ],
      },
      {
        entries: "Teaching",
        topic: "work",
        items: [
          [
            "Grade 2 teacher and phase head",
            "Mamphoku Primary School, Polokwane",
            "1/2018-",
            [
              "Teach 43 learners reading, writing and mathematics in two languages",
              "Took the class from 38% to 71% reading at grade level in one year",
              "Lead weekly planning for five foundation phase teachers",
            ],
          ],
          [
            "Grade 1 teacher",
            "Seshego Community School",
            "1/2014-12/2017",
            [
              "Started a Saturday reading club that still runs, with 60 regulars",
              "Moderated home language assessments for four schools",
            ],
          ],
        ],
      },
      {
        entries: "Education",
        topic: "study",
        items: [
          [
            "Bachelor of Education, Foundation Phase",
            "University of Limpopo",
            "2010-2013",
          ],
        ],
      },
      {
        list: "Languages",
        items: ["Sepedi", "English", "Xitsonga", "Afrikaans (reading)"],
      },
    ],
  },
  margin: {
    person: {
      fullName: "Lina Haddad",
      headline: "Graphic designer",
      phone: "+27 61 555 0177",
      email: "lina.haddad@example.com",
      location: "Cape Town",
      link: "linahaddad.example",
    },
    parts: [
      {
        profile:
          "Designer for books, exhibitions and small food brands. I work from first sketch to print, and I like sitting with the printer.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Senior designer",
            "Studio Kloof, Cape Town",
            "5/2020-",
            [
              "Designed 31 book covers, two of them shortlisted for a national design award",
              "Run print production for the studio: paper, proofs and press checks",
              "Mentor two junior designers",
            ],
          ],
          [
            "Designer",
            "Harbour Museum",
            "2/2016-4/2020",
            [
              "Set the signs and wall text for nine exhibitions, in three languages",
              "Redrew the museum map, and front desk questions dropped by half",
            ],
          ],
        ],
      },
      {
        entries: "Education",
        topic: "study",
        items: [
          ["BA Visual Communication", "Stellenbosch University", "2012-2015"],
        ],
      },
      {
        list: "Tools",
        items: ["InDesign and Illustrator", "Letterpress", "Type design"],
      },
    ],
  },
  timeline: {
    person: {
      fullName: "Priya Naidoo",
      headline: "Registered nurse, emergency care",
      phone: "+27 84 555 0129",
      email: "priya.naidoo@example.com",
      location: "Durban",
    },
    parts: [
      {
        profile:
          "Emergency nurse with eight years in busy public and private units. Calm in triage, strong on handover, and certified to teach life support.",
      },
      {
        entries: "Experience",
        topic: "work",
        items: [
          [
            "Senior nurse, emergency unit",
            "Harbour View Hospital, Durban",
            "2/2021-",
            [
              "Supervise 14 nurses over two shifts in a 32-bed unit",
              "Triage about 60 walk-in patients a shift",
              "Rewrote the handover sheet, now used by three wards",
            ],
          ],
          [
            "Professional nurse",
            "Ridge Medical Centre, Durban",
            "1/2017-1/2021",
            [
              "Prepared theatre for 8 to 10 operations a day",
              "Trained 11 new nurses on sterile procedure",
            ],
          ],
        ],
      },
      {
        licences: "Registration and certificates",
        items: [
          ["South African Nursing Council", "", "14-882301", "2027"],
          [
            "Advanced Cardiac Life Support",
            "Resuscitation Council",
            "",
            "2027",
          ],
        ],
      },
      {
        entries: "Education",
        topic: "study",
        items: [
          ["Bachelor of Nursing", "University of KwaZulu-Natal", "2013-2016"],
        ],
      },
      { list: "Languages", items: ["English", "isiZulu", "Tamil"] },
    ],
  },
  compact: {
    person: {
      fullName: "Tomás Ferreira",
      headline: "Software developer",
      phone: "+27 79 555 0135",
      email: "tomas.ferreira@example.com",
      location: "Johannesburg",
      link: "tomasferreira.example",
    },
    parts: [
      {
        profile:
          "Back-end developer with seven years on payment and logistics systems. I care about boring, observable code and short incident reports.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Senior developer",
            "Kasi Pay, Johannesburg",
            "4/2022-",
            [
              "Own the settlement service, which clears 1.2 million payments a month",
              "Cut failed settlements from 0.9% to 0.1% by making retries safe to repeat",
              "Moved nightly batch jobs to a queue, so payouts land in minutes",
              "Run the on-call rota for six developers",
            ],
          ],
          [
            "Developer",
            "Roadrunner Freight, Midrand",
            "1/2019-3/2022",
            [
              "Built the driver app's offline mode, used daily by 340 drivers",
              "Replaced a paper delivery note with a signed photo",
              "Wrote the tests that let the team release weekly instead of quarterly",
            ],
          ],
          [
            "Junior developer",
            "Sparrow Software, Pretoria",
            "2/2017-12/2018",
            [
              "Fixed 180 support tickets in the first year, then led the rewrite",
            ],
          ],
        ],
      },
      {
        list: "Languages and tools",
        items: [
          "Go",
          "TypeScript",
          "PostgreSQL",
          "Kafka",
          "Terraform",
          "Linux",
        ],
      },
      {
        entries: "Projects",
        items: [
          [
            "Load-shedding calendar",
            "Open source, 2,100 users",
            "2022-",
            ["Subscribes your phone's calendar to your suburb's schedule"],
          ],
        ],
      },
      {
        entries: "Education",
        topic: "study",
        items: [
          ["BSc Computer Science", "University of Pretoria", "2013-2016"],
        ],
      },
    ],
  },
  placard: {
    person: {
      fullName: "Amina Yusuf",
      headline: "Archivist",
      phone: "+27 83 555 0162",
      email: "amina.yusuf@example.com",
      location: "Cape Town",
      link: "archive.example.com/amina",
    },
    parts: [
      {
        profile:
          "Archivist with eight years in public collections. I list what a building holds, say what may be shown, and keep the finding aids someone else can follow.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Archivist",
            "Harbour Museum, Cape Town",
            "3/2019-",
            [
              "Catalogued 12,000 photographs from the dockyard and wrote the guide to them",
              "Set the rules for who may see personnel files, and trained the front desk in them",
              "Moved the reading-room requests onto a form, so nothing leaves without a record",
            ],
          ],
          [
            "Assistant archivist",
            "City Library, Cape Town",
            "6/2016-2/2019",
            [
              "Listed the council minutes from 1920 to 1960 and put the index online",
            ],
          ],
        ],
      },
      {
        entries: "Education",
        topic: "study",
        items: [["BA History", "University of Cape Town", "2012-2015"]],
      },
      {
        list: "Skills",
        items: ["Cataloguing", "Finding aids", "Preservation", "Enquiry desk"],
      },
    ],
  },
  selvedge: {
    person: {
      fullName: "Sello Pule",
      headline: "Market gardener",
      phone: "+27 72 555 0188",
      email: "sello.pule@example.com",
      location: "Polokwane",
    },
    parts: [
      {
        profile:
          "I grow vegetables for two Saturday markets and a hotel kitchen. I plan the beds a season ahead and keep the books in a notebook anyone can read.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Grower",
            "Pule Beds, Polokwane",
            "8/2018-",
            [
              "Supply a 40-seat kitchen with salad leaves six days a week",
              "Cut water use by mulching, and kept the crop through two dry summers",
              "Hire four pickers each harvest and pay them the same week",
            ],
          ],
          [
            "Farm hand",
            "Mogale Orchards, Tzaneen",
            "1/2015-7/2018",
            ["Packed citrus for export and checked the cold room twice a day"],
          ],
        ],
      },
      {
        list: "What I grow",
        items: ["Spinach", "Tomatoes", "Herbs", "Green beans", "Pumpkins"],
      },
      {
        entries: "Training",
        topic: "study",
        items: [["Short course in soil", "Tompi Seleka College", "6/2017-8/2017"]],
      },
    ],
  },
  stub: {
    person: {
      fullName: "Mei Chen",
      headline: "Stage manager",
      phone: "+27 61 555 0104",
      email: "mei.chen@example.com",
      location: "Durban",
      link: "stage.example.com/mei",
    },
    parts: [
      {
        profile:
          "Stage manager for touring shows and one resident theatre. I write the cue script, call the show, and keep the company to the clock.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Stage manager",
            "Playhouse, Durban",
            "2/2021-",
            [
              "Called 140 performances of three productions without a missed cue",
              "Wrote the tour book for a six-town run, including the truck and the hotels",
              "Ran the understudy rehearsals when the lead was out for a week",
            ],
          ],
          [
            "Deputy stage manager",
            "Artscape, Cape Town",
            "4/2018-1/2021",
            ["Prompted two musicals and kept the rehearsal reports"],
          ],
        ],
      },
      {
        entries: "Shows",
        items: [
          [
            "The last train",
            "Playhouse, Durban",
            "2/2024-11/2024",
            ["A new play. I called it and managed a cast of nine"],
          ],
        ],
      },
      {
        entries: "Training",
        topic: "study",
        items: [
          [
            "Diploma in theatre",
            "Durban University of Technology",
            "2014-2017",
          ],
        ],
      },
    ],
  },
  spine: {
    person: {
      fullName: "Farai Ndlovu",
      headline: "Bookkeeper",
      phone: "+27 84 555 0177",
      email: "farai.ndlovu@example.com",
      location: "Gqeberha",
    },
    parts: [
      {
        profile:
          "Bookkeeper for small firms. I close the month on time, chase what is owed, and explain the numbers in plain words to the people who own the business.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Bookkeeper",
            "Ndlovu Ledgers, Gqeberha",
            "5/2020-",
            [
              "Keep the books for 18 firms, from a bakery to a panel beater",
              "Cut one client's debtor days from 64 to 31 by invoicing the day the work ends",
              "Prepare the pack the accountant needs at year end",
            ],
          ],
          [
            "Accounts clerk",
            "Bay Hardware, Gqeberha",
            "1/2016-4/2020",
            ["Reconciled the bank each week and paid 40 suppliers"],
          ],
        ],
      },
      {
        list: "Tools",
        items: ["Xero", "Excel", "VAT returns", "Payroll"],
      },
      {
        entries: "Education",
        topic: "study",
        items: [
          [
            "National Diploma in Accounting",
            "Nelson Mandela University",
            "2013-2015",
          ],
        ],
      },
    ],
  },
  mast: {
    person: {
      fullName: "Inês Carvalho",
      headline: "Translator",
      phone: "+27 76 555 0190",
      email: "ines.carvalho@example.com",
      location: "Stellenbosch",
      link: "words.example.com/ines",
    },
    parts: [
      {
        profile:
          "I translate Portuguese and English for publishers and two universities. I keep the tone of the writer and the deadline of the editor.",
      },
      {
        entries: "Work",
        topic: "work",
        items: [
          [
            "Freelance translator",
            "Stellenbosch",
            "9/2017-",
            [
              "Translated four novels and a book of essays from Portuguese to English",
              "Turn around academic abstracts in two days for a university press",
              "Keep a glossary for each client so names stay the same across a series",
            ],
          ],
          [
            "Project assistant",
            "Page & Co, Lisbon",
            "2/2015-8/2017",
            ["Checked proofs and chased rights for a small poetry list"],
          ],
        ],
      },
      {
        list: "Languages",
        items: ["Portuguese", "English", "Spanish"],
      },
      {
        entries: "Education",
        topic: "study",
        items: [["BA Languages", "University of Lisbon", "2011-2014"]],
      },
    ],
  },
}

export function sampleCv(template: TemplateId): Cv {
  const { person, parts } = SAMPLES[template]
  const cv = newCv(template)
  return {
    ...cv,
    person: { ...cv.person, ...person },
    sections: parts.map(toSection),
  }
}
