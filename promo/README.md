# tedcraftcv promo

A 31-second promo video, made with [Remotion](https://www.remotion.dev).

```bash
npm install
npm run dev                                          # preview and edit in Remotion Studio
npx remotion render Promo out/tedcraftcv-promo.mp4   # export the MP4
```

The scenes are in `src/scenes`, in the order `src/Promo.tsx` plays them.
The CV pictures in `public/templates` are copies of the site's own; `public/shots` are screenshots of the app.
The music is original, made by `node scripts/music.mjs` into `public/music.wav`: re-run it after changing scene lengths so the chords still change on the cuts.
Remotion is free for individuals and teams of up to three.
