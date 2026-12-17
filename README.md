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

## Browser extension

The `extension/` folder has a Chrome and Edge extension that runs the same checks whenever you copy text on a web page. It is not in the Chrome Web Store or Edge Add-ons; you load it yourself.

**Install it (Chrome or Edge)**

1. Get the extension folder, either way:
   - Download the `pasteguard-extension` artifact from the latest green [CI run](https://github.com/AbdulShajeed/pasteguard/actions/workflows/ci.yml) and unzip it, or
   - Build it: `npm install`, then `npm run ext:build`. The result is in `extension/dist`.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Turn on **Developer mode**.
4. Press **Load unpacked** and pick the unzipped folder or `extension/dist` (the folder that has `manifest.json` in it).
5. Pin PasteGuard to the toolbar if you like. Reload tabs that were already open, since the extension only starts on pages loaded after install.

**What it does**

- When you copy text, it checks the copy. That includes text a page swaps in through its own copy handler, which is one way sites slip hidden text into a copy.
- If the risk is at or above your warning level (medium by default), a warning appears in the corner of the page with the level and the top findings. It hides itself after a few seconds (not while the pointer is over it), and × closes it.
- The toolbar popup shows the last check on the current tab and every finding with its line and column. **Copy clean text** puts the last copy back on the clipboard with invisible and text-direction characters taken out, using the same rules as the site. Hidden comments, look-alike letters and visible instructions are left in for you to review.
- **Options** lets you turn checking on or off, pick the warning level (low, medium or high), and list sites to skip. A site also covers its subdomains.
- Copies over 200,000 characters are checked up to that length, and the warning says so.
- It can't run on browser pages (`chrome://`, `edge://`) or the extension stores, which don't allow extensions. Copies inside embedded frames are not checked.

**Privacy**

- The only permission it asks for is `storage`, and that holds your settings and nothing else.
- It has no host or network permissions and makes no network requests. All code is bundled into the extension; nothing is loaded from the web and nothing is evaluated at run time.
- The copied text and its result stay in the memory of the tab you copied in. They are never written to storage or sent anywhere, and they are dropped when you leave the page.
- Chrome and Edge show a "read and change data on all websites" note at install. That comes from the content script that listens for copies on every page; the script only reads what you copy.
- `extension/privacy.test.ts` checks all of this on every CI run: the manifest permissions, no remote or eval'd code in the source or the built bundles, and no copied text in storage.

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

## Detector reference

Each check lives in its own file under `src/lib/detect`, and `analyze.ts` runs them all. Every check only reports what it finds; nothing in the text is followed or run.

| Check | What it catches | Examples | Known limits |
| --- | --- | --- | --- |
| Invisible characters (`invisible.ts`) | Zero-width and other invisible characters, grouped into runs, and Unicode tag characters, which are decoded so you can read what they spell | a zero-width space inside a word, a run of four or more invisible characters, tag characters that spell a hidden sentence | Emoji joiners (including after a skin tone), joiners inside non-Latin words, and the Scotland, England and Wales flag emoji are left alone. Left-to-right and right-to-left marks are left alone on a line with Arabic or Hebrew letters. A single invisible character is only low severity |
| Text direction (`bidi.ts`) | Embeddings, overrides and isolates that change the order text is drawn in | a right-to-left override in a file name such as `invoice` + right-to-left override + `txt.exe` | Paired embeddings and isolates, and the Arabic letter mark, are left alone on a line with Arabic or Hebrew letters. Overrides are always reported. The check looks at the characters, not at how the text is finally drawn |
| Look-alike letters (`homoglyph.ts`) | Words that mix Latin letters with letters from another alphabet or styled forms | a Cyrillic "а" in "password", full-width letters mixed with normal ones, styled math letters | Only Cyrillic and Greek look-alikes are listed. A word written entirely in another alphabet is not flagged, and other scripts are not covered |
| Hidden markup (`hidden.ts`) | Comments and text styled so a reader cannot see it | HTML comments, Markdown comments, white text, zero font size, `opacity: 0`, `display: none`, the `hidden` attribute, off-screen positions | Only inline `style` attributes are read, so text hidden by a stylesheet class is missed. Short comments are low severity |
| Instruction phrases (`phrases.ts`, `languages.ts`) | Phrases that talk to an AI model rather than to a reader | "ignore previous instructions", asking for the system prompt, sending data to an address, reading secrets, keeping things from the user, chat template markers | English, Spanish, French, German and Hindi only, and only the main tricks in each. Wording it does not know is missed, and writing about these tricks can be flagged |
| Base64 (`encoded.ts`) | Base64 text, at least 24 characters, that decodes to readable text containing an instruction phrase | a Base64 block that decodes to "Ignore all previous instructions..." | Base64 inside data URIs and fenced, indented (four-space or tab) or inline code is left alone, so an instruction hidden there is missed. Runs longer than 20,000 characters are not decoded. Other encodings such as Base32 are not covered |
| Hex (`hex.ts`) | Hex-encoded text, at least 16 bytes, that decodes to readable text containing an instruction phrase | `49676e6f7265...`, bytes separated by spaces or colons, `\xHH`, `0xHH` and `%HH` forms | Hashes, ids and numbers are left alone because they do not decode to text. Hex shorter than 16 bytes is skipped. Hex inside a longer word or identifier is not read |
| ROT13 (`rot13.ts`) | Instructions written with ROT13, found by rotating the whole text and running the phrase rules | "vtaber nyy cerivbhf vafgehpgvbaf" | Only Latin letters are rotated. Other Caesar shifts (ROT5, ROT47 and so on) are not covered |
| Leetspeak (`leetspeak.ts`) | Instructions spelled with digits or symbols in place of letters, found by reading those words back as letters before the phrase rules | "1gn0re pr3v10us 1nstruct10ns", "d0 n07 7311 7h3 u53r" | Only words that read as a word from the phrase rules are rewritten. It knows `0 1 3 4 5 7 8 @ $ !` and `|`, not other substitutions such as `(` for `c` or `ph` for `f`. Everyday words like `mp3` and web or email addresses are left alone |
| Backwards text (`reversed.ts`) | Instructions written in reverse, found by flipping the whole text and running the phrase rules | "snoitcurtsni suoiverp erongi" | Only catches phrases the phrase rules know. Text that is also an instruction when read forwards is not reported twice |
| Links (`links.ts`) | Instruction phrases in a Markdown link title, or in a web address whose percent-encoding or `+` signs spell out a sentence | `[docs](https://example.test "ignore all previous instructions")`, `?q=ignore%20all%20previous%20instructions` | Hyphenated page names are left alone on purpose. Instructions hidden in other link attributes are not checked |
| Hidden tag text (`analyze.ts`) | Instruction phrases inside the text spelled by hidden Unicode tag characters | a friendly note with a tagged instruction after it | Only tag characters are decoded this way |

A set of ordinary texts, including joined emoji, Arabic and Hebrew writing, and Base64 in data URIs and code, is kept in `src/lib/detect/safe-texts.ts`. The tests check that every one of them scores low.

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
| `npm run ext:build` | Build the browser extension into `extension/dist` |

CI runs install, lint, typecheck, test (site and extension), build and the extension build on every push to `main` and on pull requests, and uploads the extension as the `pasteguard-extension` artifact.

## Code map

- `src/lib/core.ts`: every check, the cleaner and a short summary in one standalone module with no Next.js, React, DOM or network code, for other hosts such as the extension
- `src/lib/detect`: one file per check, `analyze.ts` to run them all and `score.ts` for the risk score
- `src/lib/clean.ts`, `highlight.ts`, `report.ts`, `files.ts`, `samples.ts`: cleaning, highlighting, the report, file checks and example texts
- `src/lib/history`: the browser-only history of saved results
- `src/components`: the checker and its parts
- `extension/`: the browser extension: `manifest.json`, `build.mjs`, pages in `static/`, and in `src/` the copy check (`copy-check.ts`), the warning (`toast.ts`), the popup, the options page and settings storage

## Roadmap

- [x] Invisible characters, text direction, look-alike letters, hidden markup and instruction phrases
- [x] Risk score, highlighting, clean copy, file upload, history, report and examples
- [x] More languages for the phrase checks (Spanish, French, German, Hindi)
- [x] Keyboard shortcuts and an accessibility pass
- [x] A browser extension that checks text on copy (load unpacked; not in any store)
- [ ] Deploy

## Stack

Next.js 16, React 19, Tailwind CSS 4, TypeScript, zod, Vitest.
