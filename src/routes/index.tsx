import * as React from "react"
import { Link, createFileRoute } from "@tanstack/react-router"
import { MenuIcon, PlusIcon } from "lucide-react"
import { Fan } from "@/components/landing/fan"
import { Hero } from "@/components/landing/hero"
import { PressDemo } from "@/components/landing/press-demo"
import { Reader } from "@/components/landing/reader"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button, buttonVariants } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { nth, useReveal } from "@/lib/use-reveal"
import { useStart } from "@/lib/use-start"

export const Route = createFileRoute("/")({ component: Home })

const LINKS = [
  { href: "#layouts", label: "Layouts" },
  { href: "#writing", label: "Try it" },
  { href: "#privacy", label: "Privacy" },
  { href: "#questions", label: "Questions" },
]

const QUESTIONS = [
  {
    about: "Writing it",
    questions: [
      {
        q: "Is it really free?",
        a: "Yes, all of it. There's no trial, no logo stamped on your page, and nothing to pay when you press Download.",
      },
      {
        q: "Does it suit my kind of work?",
        a: "Yes. You're never asked to pick a job from a list. Name the parts whatever you like, and add things like licences, trade papers, projects or references if you need them.",
      },
      {
        q: "I already have a CV. Must I start over?",
        a: "No. Open your old PDF or Word file here, or paste the words in. We sort it into parts and show you each one to check. Photos don't come along, and we can't read a scanned page.",
      },
      {
        q: "Can I do it on my phone?",
        a: "Yes, from start to finish. You can send the PDF straight to WhatsApp or email too.",
      },
      {
        q: "Does AI write any of it?",
        a: "No. Every word is yours. We only point out things worth a second look, like a date that doesn't add up, and you decide what to do about it.",
      },
    ],
  },
  {
    about: "Sending it",
    questions: [
      {
        q: "Can I get a Word file?",
        a: "Yes, PDF or Word. The PDF looks just like your page. The Word file is plainer, so it stays neat when someone edits it.",
      },
      {
        q: "Can I match it to a job advert?",
        a: "Yes. Paste the advert in and we show you what it asks for that your CV never mentions.",
      },
      {
        q: "What if it spills onto a second page?",
        a: "Press Fit to 1 page. It closes up the gaps first, and never makes the words too small to read. If it still won't fit, we tell you roughly how many lines to cut.",
      },
      {
        q: "What should I post on a job site?",
        a: "Choose Public copy when you download. It leaves out things like your address, ID number and phone number. Read it through before you post it, in case something slipped past.",
      },
    ],
  },
  {
    about: "Keeping it safe",
    questions: [
      {
        q: "Where does my CV go?",
        a: "Nowhere. It stays on the phone or computer you wrote it on. If you clear your browser or lose the device it's gone, so press Back up now and then and keep that file somewhere safe.",
      },
      {
        q: "What if I get a new phone?",
        a: "Press Back up on the old one, send yourself the file, and press Restore on the new one. Everything comes back, ready to edit.",
      },
      {
        q: "I'm at an internet café. Is it safe?",
        a: "Press This is a shared computer before you write. Nothing is kept, and it all clears when you finish or walk away for 15 minutes. Send yourself the files you downloaded, then delete them from that computer.",
      },
      {
        q: "Can I lock it?",
        a: "Yes, set a passcode and nobody can open your CVs here without it. We can't reset it for you, so don't lose it.",
      },
      {
        q: "Does it work without internet?",
        a: "Yes, once you've opened your CVs here one time. After that you can write and download with no data or signal.",
      },
    ],
  },
]

const heading =
  "font-display text-[clamp(38px,10.4vw,56px)] leading-[1.02] tracking-[-0.045em] lg:text-[76px]"
const lede = "max-w-[40ch] text-lg leading-relaxed sm:text-xl"
const section =
  "mx-auto w-full max-w-[1240px] scroll-mt-20 px-4 py-20 sm:px-8 sm:py-32"

function Home() {
  useReveal()
  return (
    <div className="overflow-x-clip bg-canvas">
      <Header />
      <main>
        <Hero />

        <section id="layouts" className="scroll-mt-16 pt-28 sm:pt-44">
          <div
            data-reveal="up"
            className="mx-auto flex max-w-[1240px] flex-col items-center px-4 text-center sm:px-8"
          >
            <h2 className={heading}>Pick one. Make it yours.</h2>
            <p className={`${lede} mt-6`}>
              Change the colour, the lettering or the whole layout whenever you
              like. Your words stay put.
            </p>
          </div>
          <Fan />
          <div className="flex justify-center px-4 pb-16 sm:pb-20">
            <Link to="/app/layouts" className={buttonVariants({ size: "sm" })}>
              View more layouts
            </Link>
          </div>
        </section>

        <section id="writing" className={section}>
          <div
            data-reveal="up"
            className="mb-12 flex flex-wrap items-end justify-between gap-x-16 gap-y-6 sm:mb-16"
          >
            <h2 className={`${heading} max-w-[9ch]`}>
              Spot a mistake? Tap it.
            </h2>
            <p className={`${lede} lg:pb-2`}>
              What you see is the page you'll send. Tap any line to fix it. Go
              on, change this one.
            </p>
          </div>
          <div data-reveal="up">
            <PressDemo />
          </div>
        </section>

        <section
          className={`${section} grid items-center gap-x-20 gap-y-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]`}
        >
          <div className="max-lg:order-2">
            <Reader />
          </div>
          <div data-reveal="up" style={nth(1)}>
            <h2 className={heading}>A computer may read it first</h2>
            <p className={`${lede} mt-7`}>
              Many companies let a computer sort CVs before anyone opens them.
              Fancy ones can come out scrambled.
            </p>
            <p className={`${lede} mt-4`}>
              Slide the line to see what the computer gets from ours. Same
              words, right order. You can check your own the same way.
            </p>
          </div>
        </section>

        <Privacy />

        <section id="questions" className={section}>
          <h2 data-reveal="up" className={heading}>
            You might be wondering
          </h2>
          <div className="mt-14 grid items-start gap-x-12 gap-y-14 sm:mt-20 lg:grid-cols-3">
            {QUESTIONS.map(({ about, questions }, i) => (
              <div key={about} data-reveal="up" style={nth(i)}>
                <h3 className="border-b-2 border-ink pb-4 text-xl font-semibold tracking-[-0.02em]">
                  {about}
                </h3>
                {questions.map(({ q, a }) => (
                  <details key={q} className="group border-b border-ink/15">
                    <summary className="flex list-none items-start justify-between gap-4 py-4 text-lg leading-snug select-none [&::-webkit-details-marker]:hidden">
                      {q}
                      <PlusIcon
                        aria-hidden
                        className="mt-0.5 size-5 shrink-0 text-teal-ink transition-transform duration-200 ease-out group-open:rotate-45"
                      />
                    </summary>
                    <p className="pr-8 pb-6 leading-relaxed text-mist">{a}</p>
                  </details>
                ))}
              </div>
            ))}
          </div>
        </section>
      </main>
      <Closing />
    </div>
  )
}

const DETAILS = [
  { label: "Your name", width: "62%" },
  { label: "Your number", width: "78%" },
  { label: "Where you live", width: "54%" },
  { label: "Who you worked for", width: "88%" },
]

function Privacy() {
  return (
    <section
      id="privacy"
      className="scroll-mt-16 bg-[#0a0a0a] text-[#fafafa] dark:bg-surface"
    >
      <div className="mx-auto grid w-full max-w-[1240px] gap-x-20 gap-y-14 px-4 py-24 sm:px-8 sm:py-36 lg:grid-cols-2">
        <div data-reveal="up">
          <h2 className={heading}>Here’s all we know about you</h2>
          <p className={`${lede} mt-8 text-[#fafafa]/75`}>
            Your CV is written, saved and turned into a PDF on your own phone or
            computer. It's never sent to us, so there's nothing here for anyone
            to steal, sell or lose.
          </p>
          <p className={`${lede} mt-4 text-[#fafafa]/75`}>
            Don't take our word for it. Open your CV, switch off your internet
            and carry on writing.
          </p>
        </div>
        <ul
          data-reveal="ink"
          aria-label="Nothing"
          className="flex flex-col self-center rounded-[4px] px-6 py-8 text-[#171717] sheet sm:px-10 sm:py-12"
        >
          {DETAILS.map(({ label, width }, i) => (
            <li
              key={label}
              aria-hidden
              className="border-b border-black/10 py-4 last:border-0 sm:py-5"
            >
              <span className="text-sm text-[#525252]">{label}</span>
              <span
                style={{ ...nth(i), width }}
                className="blackout mt-2 block h-8 bg-[#0a0a0a] sm:h-10"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Header() {
  return (
    <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
      <div className="absolute inset-0 -z-10 bg-canvas/90 backdrop-blur-md" />
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-2 px-4 sm:px-8">
        <Link to="/" aria-label="tedcraftcv home" className="rounded-md">
          <Logo />
        </Link>
        <nav
          aria-label="Page"
          className="ml-auto flex items-center gap-7 pr-5 text-sm font-medium max-lg:hidden"
        >
          {LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="underline-offset-4 hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2 max-lg:ml-auto">
          <span className="max-sm:hidden">
            <ThemeToggle />
          </span>
          <Link to="/app" className={buttonVariants({ size: "sm" })}>
            Write your CV
          </Link>
          <Menu>
            <Hint label="On this page">
              <MenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="On this page"
                    className="-mr-2 lg:hidden"
                  />
                }
              >
                <MenuIcon />
              </MenuTrigger>
            </Hint>
            <MenuContent align="end">
              {LINKS.map(({ href, label }) => (
                <MenuItem
                  key={href}
                  onClick={() =>
                    document
                      .querySelector(href)
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  {label}
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
        </div>
      </div>
    </header>
  )
}

/** The last thing on the page is the first line of your CV. */
function Closing() {
  const { start, problem } = useStart()
  const [name, setName] = React.useState("")
  return (
    <footer>
      <div className="mx-auto w-full max-w-[1440px] px-4 pt-16 pb-24 sm:px-8 sm:pt-24 sm:pb-36">
        <form
          data-reveal="up"
          onSubmit={(event) => {
            event.preventDefault()
            void start("ledger", { fullName: name.trim() })
          }}
        >
          <label htmlFor="closing-name" className="text-lg sm:text-xl">
            Every CV starts with the same line.
          </label>
          <input
            id="closing-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Your name"
            autoComplete="name"
            className="mt-4 block w-full border-b-2 border-ink bg-transparent pb-3 font-display text-[clamp(52px,14vw,170px)] leading-none tracking-[-0.05em] caret-teal transition-colors outline-none placeholder:text-ink/20 focus:border-teal"
          />
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button type="submit" size="lg">
              Start my CV
            </Button>
            {problem}
          </div>
        </form>
      </div>
      <div className="border-t border-ink/15">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-5 px-4 py-6 text-sm sm:px-8">
          <Logo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/app" className="underline-offset-4 hover:underline">
              Your CVs
            </Link>
            {LINKS.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                className="underline-offset-4 hover:underline"
              >
                {label}
              </a>
            ))}
          </nav>
          <p className="text-mist">
            Created by{" "}
            <a
              href="https://frontendted.co.za"
              rel="noopener noreferrer"
              className="text-ink underline-offset-4 hover:underline"
            >
              ted.code
            </a>
          </p>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  )
}
