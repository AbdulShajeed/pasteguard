import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

const TRICKS = [
  {
    title: "Invisible characters",
    body: "Zero-width spaces and Unicode tag characters take up no room on screen, but a model still reads them. A whole sentence can hide inside a normal-looking line.",
  },
  {
    title: "Text-direction tricks",
    body: "Right-to-left override characters flip how text is drawn, so what you read is not the order a model or a script sees.",
  },
  {
    title: "Look-alike letters",
    body: "A Cyrillic \"а\" looks the same as a Latin \"a\". Mixed into a word, it can slip past filters and fool a quick read.",
  },
  {
    title: "Hidden markup",
    body: "HTML comments and text styled to be invisible (white on white, size zero, display: none) never show up on a page, but they come along when you copy it.",
  },
  {
    title: "Instruction phrases",
    body: "Lines like \"ignore your previous instructions\" or \"send this to a web address\" are aimed at the AI, not at you.",
  },
];

const EXTENSION_POINTS = [
  {
    title: "Checks every copy",
    body: "Copy text on any page and the same checks run right away, including on text a site swaps into the copy behind your back.",
  },
  {
    title: "Warns only when it matters",
    body: "A small warning shows the risk level and what was found. You pick the level where warnings start, and the sites to skip.",
  },
  {
    title: "Copy clean text",
    body: "The toolbar button lists every finding and can put the copy back on your clipboard with the invisible characters taken out.",
  },
];

const EXTENSION_DOCS = "https://github.com/AbdulShajeed/pasteguard#browser-extension";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-6 pb-20 outline-none">
        <section className="py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            Check before you paste
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            See the hidden instructions in text before an AI does.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
            Web pages, documents, emails and tool descriptions can carry
            instructions that you cannot see but an AI model can read. This is
            called indirect prompt injection. PasteGuard checks text for these
            tricks and shows you where each one is.
          </p>
          <p className="mt-6 max-w-2xl rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm text-zinc-700 dark:text-zinc-300">
            Everything runs in your browser. The text you check is never
            uploaded, and PasteGuard only reads and flags it. It never follows
            anything it finds.
          </p>
          <Link
            href="/check"
            className="mt-8 inline-block rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Check some text
          </Link>
        </section>

        <section aria-labelledby="tricks">
          <h2 id="tricks" className="text-2xl font-semibold tracking-tight">
            Five ways instructions hide in text
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {TRICKS.map((t) => (
              <li
                key={t.title}
                className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
              >
                <h3 className="font-semibold">{t.title}</h3>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {t.body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="extension" className="mt-20">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            Browser extension
          </p>
          <h2 id="extension" className="mt-2 text-2xl font-semibold tracking-tight">
            Catch it the moment you copy
          </h2>
          <p className="mt-4 max-w-2xl text-zinc-600 dark:text-zinc-400">
            The PasteGuard extension for Chrome and Edge checks text as you copy
            it, so you find out before it reaches an AI chat or agent.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {EXTENSION_POINTS.map((p) => (
              <li
                key={p.title}
                className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
              >
                <h3 className="font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {p.body}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm text-zinc-700 dark:text-zinc-300">
            It asks only for storage, for your settings. It has no network
            access, and what you copy stays in the tab you copied it in. It is
            never saved or sent anywhere.
          </p>
          <a
            href={EXTENSION_DOCS}
            className="mt-8 inline-block rounded-full border border-emerald-600 px-6 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-400"
          >
            How to install it (load unpacked)
          </a>
        </section>
      </main>
    </>
  );
}
