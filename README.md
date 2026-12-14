# tedcraftcv

A CV builder that runs entirely in the browser. CVs are saved in IndexedDB on
the person's own device and never sent anywhere. See [docs/plan.html](docs/plan.html).

```bash
npm run dev            # http://localhost:3000
npm test               # the model, tips, backup, import, PDF and Word tests
npm run test:privacy   # builds, then proves nothing can leave the site (needs Chrome)
```

- `src/cv`: the CV model, storage and autosave
- `src/cv/backup.ts`: the backup file. It rebuilds each CV from known fields, so
  a field added to the model must be added here too or a backup will lose it.
- `src/cv/vault.ts`: the passcode. CVs are encrypted with a random key, and the
  passcode unlocks that key. `store.ts` decides where a CV goes: the browser's
  storage, the same but encrypted, or only memory on a shared computer.
- `src/cv/public.ts`: what a copy for posting online leaves out
- `src/cv/tips.ts`: the tips. Each is a rule that stays silent unless it is sure,
  so a new one needs a test for what it must not flag as well as what it must.
- `src/import`: reads an old CV. `pdf.ts` and `word.ts` turn a file into lines,
  `sort.ts` turns lines into parts. The sorting is guesswork, so the review page
  shows it beside the original and nothing is saved until the person says so.
- `src/cv/advert.ts`: compares a pasted job advert with the CV, word by word. It
  has no list of jobs or skills, only everyday words to ignore.
- `src/cv/design.ts`: the six layouts. Each is a set of design choices, so a new
  one is a new entry here. Then run `npm run templates` to redraw the pictures.
- `src/pdf`: draws any design as a PDF, in a worker
- `src/word`: writes the same CV as a Word file, always one column. Its library
  loads only in the editor.
- `src/components/editor`: the form, the design controls and the page view
- `src/components/landing`: the landing page's working demos
- `scripts/patch-react-pdf.mjs`: runs after install. It fixes faults in
  the PDF library that made CV-reading software join words or misread letters.
- `src/pdf/fit.ts`: finds the gentlest tightening that saves a page, by drawing it
- `src/pdf/reading.ts`: reads a finished PDF back and finds words that went
  missing.
- `src/offline/sw.js`: keeps a copy of the app so it opens without internet.
  `scripts/offline.ts` lists the files it needs at build time, so it only runs in
  a build, never in `npm run dev`.
- `src/lib/security.ts`: the browser rules that block sending data out. They
  must cover `/assets` too, because workers take their rules from their own file.
