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
