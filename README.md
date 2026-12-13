# tedcraftcv

A CV builder that runs entirely in the browser. CVs are saved in IndexedDB on
the person's own device and never sent anywhere. See [docs/plan.html](docs/plan.html).

```bash
npm run dev            # http://localhost:3000
npm test               # model and PDF text tests
npm run test:privacy   # builds, then proves nothing can leave the site (needs Chrome)
```

- `src/cv`: the CV model, storage and autosave
- `src/pdf`: the template and PDF maker, run in a worker
- `src/components/editor`: the form and the page view
- `src/lib/security.ts`: the browser rules that block sending data out. They
  must cover `/assets` too, because workers take their rules from their own file.
