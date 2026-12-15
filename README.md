# BLACKSITE

The browser prototype runs a three-room expedition using Babylon.js.
Rapier 3D handles movement. Use Node.js 24 with npm and a browser
with WebGL and WebAssembly support.

## Local development

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite for the expedition. Append `/physics/`
to the server origin for the isolated Rapier 3D checks. Use **Run again**
to repeat the connected facility checks and flat-ground trials. The game does not load this experiment.
Stop the server with Ctrl+C.

## Validation

- `npm test` runs the full Vitest suite, including headless physics checks.
- `npm run build` checks strict TypeScript and builds the app into `dist/`.
- `npm run build:physics` builds the separate probe into `physics/dist/`.
  Serve it with `npx vite preview physics` after building.
