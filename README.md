# PasteGuard

Check text for hidden instructions before you paste it into an AI chat or agent.

Web pages, documents, emails and tool descriptions can carry instructions that a person cannot see but an AI model can read. This is called indirect prompt injection. PasteGuard looks for the common tricks and shows where each one is. It flags things; it never follows any instruction it finds.

**Everything runs in your browser.** The text you check is not uploaded anywhere.

## What it looks for

- Invisible and zero-width characters, including Unicode tag characters that can hide a whole sentence
- Text-direction override characters
- Look-alike letters from other alphabets mixed into words
- HTML comments and text styled to be hidden
- Phrases aimed at an AI, such as "ignore your previous instructions"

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

## Stack

Next.js 16, React 19, Tailwind CSS 4, TypeScript, zod, Vitest.
