# snow-globe-jiggle

360° Christmas snow globe with independent natural jiggle physics for boobs and butt (Three.js).

## Run locally

Serve the folder with any static server, then open in a browser that supports ES modules and WebGL:

```bash
python -m http.server 8000
```

Open http://localhost:8000

- Drag to orbit the globe
- Click and drag on the colored spheres (placeholder jiggle zones) to push them
- Snow falls inside the glass

## Next steps

- Replace placeholder spheres with the real character model (GLB)
- Add proper bone/vertex group jiggle for left/right boob and left/right butt
- Improve glass material and base
- Add shake detection (device motion + mouse velocity)
- Christmas lighting and optional sound
