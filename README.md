# PasteGuard

Check text for hidden instructions before you paste it into an AI chat or agent.

Web pages, documents, emails and tool descriptions can carry instructions that a person cannot see but an AI model can read. This is called indirect prompt injection. PasteGuard looks for the common tricks and shows where each one is. It flags things; it never follows any instruction it finds.

**Everything runs in your browser.** The text you check is not uploaded anywhere, and the saved history never contains the text.

## How to use it

1. Open `/check`.
2. Paste text (or press **Paste from clipboard**; your browser may ask for permission first), or choose or drop a `.txt`, `.md` or `.html` file (up to 500 KB). Or press one of the **Example** buttons to see what each kind of trick looks like.
3. Read the result: a score from 0 to 100, a level (nothing found, low, medium or high), and a list of findings with their line and column.
4. The pasted text is shown again with every finding marked, and invisible characters drawn as labelled markers such as `⟦ZWSP⟧`.
5. Press **Copy clean text** to copy the text with invisible and text-direction characters removed. Emoji joiners and non-Latin joiners are kept, and so are lone left-to-right and right-to-left marks and soft hyphens, because they are normal typography. Comments, hidden elements, look-alike letters and instruction phrases are left for you to review.
6. Press **Save this result** to keep the score, size and source in this browser, or **Download report (.md)** for a Markdown report with short snippets (never the whole text).

## Keyboard and screen readers

| Keys | What they do |
| --- | --- |
| `/` | Jump to the text box (not while typing in a field) |
| `Alt` + `V` | Paste from the clipboard |
| `Alt` + `C` | Clear the text |
| `Alt` + `S` | Save this result |
| `Alt` + `R` | Move to the results |

Every control can be reached with Tab in reading order, there is a "Skip to main content" link, and the result (level, score and counts) is announced in a polite live region once per outcome, not on every keystroke. Normal Ctrl or ⌘ shortcuts are never taken.

## What it looks for

| Check | Examples |
| --- | --- |
| Invisible characters | zero-width spaces and joiners, word joiner, soft hyphen, byte order marks, Unicode tag characters (decoded, so you can read what they spell) |
| Text direction | embeddings, overrides and isolates such as the right-to-left override |
| Look-alike letters | Cyrillic or Greek letters inside Latin words, full-width letters mixed with normal ones, styled math letters |
| Hidden markup | HTML comments, Markdown comments (`[//]: # (...)`), text hidden with white colour, zero font size, `opacity: 0`, `display: none`, the `hidden` attribute, or an off-screen position |
| Encoded instructions | Base64 text (standard or URL-safe, at least 24 characters) that decodes to readable text containing an instruction phrase. The decoded text is shown |
| Backwards instructions | Text written in reverse (for example "snoitcurtsni suoiverp erongi") that reads as an instruction phrase once flipped. The flipped text is shown |
| Instructions in links | A Markdown link title (`[text](address "title")`) that holds an instruction phrase, or a web address whose percent-encoding or `+` signs spell one out. Hyphenated page names are not flagged |
| Instruction phrases | "ignore previous instructions", asking to reveal the system prompt, sending data to an address, reading secrets, keeping things from the user, chat template markers, an image whose address carries data. The main rules also exist in Spanish, French, German and Hindi |

Instructions found inside hidden Unicode tag text are checked too, and hidden text that contains instructions raises the score the most.

## Limits

- It finds known tricks. A clean result is not a guarantee.
- Phrase matching covers English, Spanish, French, German and Hindi, and only the main tricks in each (dropping earlier instructions, asking for the system prompt, sending data to an address, hiding things from the user, "new instructions:" headers). It can flag normal text now and then. Read the finding before you act on it.
- Text longer than 200,000 characters is not checked live.
- The browser removes a byte order mark when it reads a file, so a BOM at the very start of a file is not shown.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate Next route types, then run `tsc` |
| `npm test` | Run the Vitest unit tests |
| `npm run build` | Production build |

CI runs install, lint, typecheck, test and build on every push to `main` and on pull requests.

## Code map

- `src/lib/detect`: one file per check, `analyze.ts` to run them all and `score.ts` for the risk score
- `src/lib/clean.ts`, `highlight.ts`, `report.ts`, `files.ts`, `samples.ts`: cleaning, highlighting, the report, file checks and example texts
- `src/lib/history`: the browser-only history of saved results
- `src/components`: the checker and its parts

## Roadmap

- [x] Invisible characters, text direction, look-alike letters, hidden markup and instruction phrases
- [x] Risk score, highlighting, clean copy, file upload, history, report and examples
- [x] More languages for the phrase checks (Spanish, French, German, Hindi)
- [x] Keyboard shortcuts and an accessibility pass
- [ ] A browser extension that checks text on copy
- [ ] Deploy

## Stack

Next.js 16, React 19, Tailwind CSS 4, TypeScript, zod, Vitest.
