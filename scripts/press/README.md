# The press on the homepage

Source of `public/press-{dark,light}.webp`. Only needed to change the picture,
so its tools are not project dependencies. In a copy of this folder:

```sh
npm i three@0.170.0 three-mesh-bvh@0.7.8 three-gpu-pathtracer@0.0.23 esbuild
npx esbuild model.mjs --bundle --outfile=press.out.js
echo '<script src="press.out.js"></script>' > press.html
node render.mjs 2800 840 900 raw.png        # add "light" for the light one
node clean.mjs raw.png press.png            # the same here
cwebp -q 84 press.png -o press-dark.webp
cwebp -q 93 -resize 1400 0 press.png -o press-dark-small.webp
```

The measurements in `.feed` and `.press` in `src/styles.css` follow the model.
