import { Link, createFileRoute } from "@tanstack/react-router"
import { ArrowUpIcon, ChevronDownIcon, MenuIcon } from "lucide-react"
import { Mesh } from "@/components/landing/backdrop"
import extracted from "@/components/landing/extracted.txt?raw"
import { Hero } from "@/components/landing/hero"
import { PressDemo } from "@/components/landing/press-demo"
import { Logo } from "@/components/logo"
import { TemplateGallery, templateImage } from "@/components/template-gallery"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button, buttonVariants } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"

export const Route = createFileRoute("/")({ component: Home })

const LINKS = [
  { href: "#layouts", label: "Layouts" },
  { href: "#writing", label: "How it works" },
  { href: "#privacy", label: "Privacy" },
  { href: "#questions", label: "Questions" },
]

const QUESTIONS = [
  {
    q: "Is it really free?",
    a: "Yes. Every layout, every change and every download. There is no trial, no watermark and nothing to unlock when you press Download.",
  },
  {
    q: "Will it suit my kind of work?",
    a: "Yes. Nothing asks you to choose a job from a list. Every heading can be renamed, and there are ready-made parts for licence numbers, trade papers, registrations, projects and referees. If yours isn't there, add a heading of your own.",
  },
  {
    q: "I have a CV already. Must I type it all again?",
    a: "No. Choose your PDF or Word file, or paste the words. It is read on your device and sorted into parts, and you check each part beside your old words before it becomes a new CV. Anything we couldn't place is shown to you. Photos stay behind, and a scan has no words we can read.",
  },
  {
    q: "Will a job site's software be able to read it?",
    a: "You can check. Above your page, choose “As software reads it”. Your finished PDF is opened and read back as plain words, in the order software gets them, and any word that didn't come through is named. No two job sites work alike, so nobody can promise you all of them.",
  },
  {
    q: "Can I get it as a Word file?",
    a: "Yes. Press Download and choose PDF or Word. The PDF looks exactly like your page. The Word file has the same words in one plain column, because that is what stays tidy when you or a recruiter edits it.",
  },
  {
    q: "Can I do it all on my phone?",
    a: "Yes. The whole thing works on a phone, including the download and sharing the PDF straight to WhatsApp or email.",
  },
  {
    q: "Does it work without internet?",
    a: "Yes, after your first visit. Open your CVs once while you're online and the app keeps a copy of itself, about 3 MB, so you can write and download with no data or signal. Want it on your home screen? If your browser can do that, the Your CVs page has an “Install the app” button. If your browser is set to save data, it waits until you install it.",
  },
  {
    q: "What happens if I change phones or clear my browser?",
    a: "Your CVs live in this browser on this device, so they don't follow you, and clearing the browser's data deletes them. Press Back up on the Your CVs page to save them all to one file. Open that file with Restore, on this device or another, and they come back ready to edit.",
  },
  {
    q: "Is it safe on a shared computer?",
    a: "Press “This is a shared computer” on the Your CVs page before you write. Nothing is saved then, and it all goes when you press Finish, close the tab or leave it for 15 minutes. Files you download do stay on that computer, so send them to yourself and delete them. On your own phone or computer, set a passcode instead: your CVs are scrambled and only the passcode opens them. Nobody can reset it, so keep a backup.",
  },
  {
    q: "Will it tell me what to fix?",
    a: "It points out what it is sure about, and quotes your own words back: a job that ends before it starts, a long gap, a line that says “responsible for” and not what you did, an ID number on the page. You get three notes at most at a time, and no score. Dismiss a note and it stays gone.",
  },
  {
    q: "Can I put it on a job board?",
    a: "Press Download and choose Public copy. It leaves out your street address, ID number, birth date, phone number, licence numbers and referees. You see each thing first and can put any of it back. Your own CV stays as it is. It can miss something, so read the file before you post it.",
  },
  {
    q: "What if it runs a few lines onto a second page?",
    a: "Press “Fit to 1 page”. It takes out a little space, and only then makes the text smaller, never below a size that's comfortable on paper. If that isn't enough, it tells you about how many lines to cut. Two full pages are fine too, and some government jobs ask for more.",
  },
  {
    q: "Can I check it against a job advert?",
    a: "Yes. Paste the advert under Tips, and each line that asks for something your CV never mentions is listed with the words marked. It works by comparing words, for any job. You get no score, because only the employer knows how they choose.",
  },
  {
    q: "Does AI write any of it?",
    a: "No. There is no AI here. The notes come from fixed rules that run on your device, and nothing changes your words but you.",
  },
]

const heading =
  "text-[34px] leading-[1.05] font-semibold tracking-[-0.04em] sm:text-5xl"
const lede = "mt-4 max-w-[54ch] text-lg leading-relaxed text-mist"
const section =
  "mx-auto w-full max-w-6xl scroll-mt-16 px-4 py-16 sm:px-6 sm:py-20"

function Home() {
  return (
    <div className="overflow-x-clip">
      <Header />
      <main>
        <Hero />

        <section id="layouts" className={section}>
          <h2 className={heading}>Six layouts. Change anything.</h2>
          <p className={lede}>
            Change the colour, the font, the spacing, where the dates go and how
            your name sits. Switch layout halfway through and every word comes
            with you.
          </p>
          <TemplateGallery className="mt-12" />
        </section>

        <section id="writing" className={section}>
          <h2 className={heading}>See a mistake? Press it.</h2>
          <p className={lede}>
            You write beside the real page, not a sketch of it. Press any line
            to change it. Try it here.
          </p>
          <div className="mt-12">
            <PressDemo />
          </div>
        </section>

        <section className={section}>
          <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="lg:sticky lg:top-28">
              <h2 className={heading}>Software reads it before people do</h2>
              <p className={lede}>
                Many employers run CVs through a program first. Sidebars and
                text boxes can reach it in the wrong order, or not at all.
              </p>
              <p className={lede}>
                These pages are built in one reading order, from real text. This
                is Lina's page, and exactly what a plain text reader gets out of
                it.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="overflow-hidden rounded-[24px] bg-canvas p-5">
                <img
                  src={templateImage("margin")}
                  alt="A CV with its headings in the margin, for Lina Haddad, graphic designer"
                  width={1100}
                  height={1556}
                  loading="lazy"
                  className="h-auto w-full rounded-[3px] sheet"
                />
              </div>
              <pre
                tabIndex={0}
                aria-label="The text a program reads from that page"
                className="h-[420px] overflow-y-auto rounded-[24px] border border-line bg-surface p-6 font-mono text-[12.5px] leading-[1.75] whitespace-pre-wrap sm:h-0 sm:min-h-full"
              >
                {extracted}
              </pre>
            </div>
          </div>
        </section>

        <section id="privacy" className={section}>
          <div className="relative isolate overflow-hidden rounded-[28px] border border-line px-6 py-12 sm:px-12 sm:py-16">
            <Mesh />
            <h2 className={`${heading} max-w-[16ch]`}>
              We can't lose what we never had
            </h2>
            <div className="mt-10 grid gap-x-14 gap-y-8 text-lg leading-relaxed lg:grid-cols-2">
              <p>
                A CV has your phone number, where you live and everyone you've
                worked for. Ours has no server to put that on. It's saved in
                your browser, and the files are made on your own phone or
                computer.
              </p>
              <p>
                You don't have to take our word for it. The site tells your
                browser to refuse any connection to anyone else, so it couldn't
                send your CV away if it tried. Open a CV, turn off your
                internet, and you can still write it and download it.
              </p>
            </div>
          </div>
        </section>

        <section
          id="questions"
          className={`${section} grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}
        >
          <h2 className={heading}>Fair questions</h2>
          <div className="border-t border-line">
            {QUESTIONS.map(({ q, a }) => (
              <details key={q} className="group border-b border-line">
                <summary className="flex list-none items-center justify-between gap-6 py-5 text-lg font-medium tracking-[-0.01em] select-none [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDownIcon
                    aria-hidden
                    className="size-5 shrink-0 text-mist transition-transform duration-200 ease-out group-open:rotate-180"
                  />
                </summary>
                <p className="max-w-[62ch] pb-6 leading-relaxed text-mist">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

function Header() {
  return (
    <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
      <div className="absolute inset-0 -z-10 bg-paper/80 [mask-image:linear-gradient(to_bottom,black_60%,transparent)] backdrop-blur-md" />
      <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-2 px-4 sm:px-6">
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

function Footer() {
  return (
    <footer className="mt-8 border-t border-line bg-subtle/70 dark:bg-surface/50">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <p className="max-w-[12ch] text-5xl leading-none font-semibold tracking-[-0.05em] sm:text-7xl">
            Go on, put it in writing.
          </p>
          <a
            href="#hero-name"
            className={buttonVariants({ size: "lg", className: "mt-9" })}
          >
            Start my CV
            <ArrowUpIcon aria-hidden />
          </a>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 content-start gap-x-14 gap-y-8 text-sm md:justify-self-end"
        >
          <div className="flex flex-col gap-3">
            <p className="text-mist">Write</p>
            <Link
              to="/app"
              className="w-fit underline-offset-4 hover:underline"
            >
              Your CVs
            </Link>
            <Link
              to="/app/layouts"
              className="w-fit underline-offset-4 hover:underline"
            >
              Layouts
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-mist">This page</p>
            {LINKS.slice(1).map(({ href, label }) => (
              <a
                key={href}
                href={href}
                className="w-fit underline-offset-4 hover:underline"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 py-6 text-sm text-mist sm:px-6">
          <Logo />
          <p>Your CV never leaves your device.</p>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  )
}
