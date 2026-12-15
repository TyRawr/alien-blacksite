# BLACKSITE

The Babylon.js prototype starts on a fixed three-room expedition.
Rapier 3D handles movement. Use Node.js 24 with npm and a browser
with WebGL and WebAssembly support.

## Local development

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Seeded development runs have two floors.
Clear the required fights, stand on the blue lift ring and press E.
On floor two, clear the route and Final, then press E on the green ring.

- `?seed=3` has a short first floor with one required fight.
- `?seed=11&floors=1` replays the six-room single-floor expedition.
- `?seed=42` and `?seed=12345` load different expeditions.
- `?seed=random` draws a new seed on page load. Copy the HUD number
  into `?seed=NUMBER` to replay. Restart keeps the same layout.
- `?room=entry&rotation=90` previews one room and overrides the seed.

Restart always returns to floor one with fresh resources.
The root URL without parameters and production builds use the fixed map.

Append `/physics/`
to the server origin for the isolated Rapier 3D checks. Use **Run again**
to repeat the connected facility checks and flat-ground trials. The game does not load this experiment.
Stop the server with Ctrl+C.

## Validation

- `npm test` runs the full Vitest suite, including headless physics checks.
- `npm run build` checks strict TypeScript and builds the app into `dist/`.
- `npm run build:physics` builds the separate probe into `physics/dist/`.
  Serve it with `npx vite preview physics` after building.
