# BLACKSITE

The Babylon.js prototype starts a generated two-floor expedition.
Rapier 3D handles movement. Use Node.js 24 with npm and a browser
with WebGL and WebAssembly support.

## Local development

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The root URL draws a fresh seed on each load
in development and production.
Clear the required fights, stand on the blue lift ring and press E.
On floor two, clear the route and Final, then press E on the green ring.

- `?seed=3` has a short first floor with one required fight.
- `?seed=11&floors=1` replays the six-room single-floor expedition.
- `?seed=42` and `?seed=12345` load different expeditions.
- `?seed=random` draws a new seed on page load. Copy the HUD number
  into `?seed=NUMBER` to replay with matching G and C versions. Include
  `&floors=1` for a single-floor replay. Live combat and drops can vary.
- `?fixed=1` selects the original three-room facility and overrides the seed.
- `?room=entry&rotation=90` overrides both options in development only.

Restart keeps the seed and returns to floor one with fresh resources.
Invalid seeds or failed startup generation load the fixed map with a HUD
warning. If the lift fails, the current floor stays playable. Press E to retry.

Append `/physics/`
to the server origin for the isolated Rapier 3D checks. Use **Run again**
to repeat the connected facility checks and flat-ground trials. The game does not load this experiment.
Stop the server with Ctrl+C.

## Validation

- `npm test` runs the full Vitest suite, including headless physics checks.
- `npm run build` checks strict TypeScript and builds the app into `dist/`.
- `npm run build:physics` builds the separate probe into `physics/dist/`.
  Serve it with `npx vite preview physics` after building.

## Seed regression

Run `npm test -- src/seed-regression.test.ts --reporter=verbose --silent=false`
for seeds 0, 1, 3, 11, 42, 12345, 2147483648 and 4294967295.
`npm run test:seeds` adds all seeds from 0 through 127, skipping duplicates.
Each seed covers a single-floor extraction and both floors of a two-floor
run. Each case compares the validated population with a fresh client replay.

Placement retries count candidate attempts beyond one per room in accepted
layouts. Validation retries count discarded layouts. Counts exclude the
second generation for replay and the intentional failure fixture.
For failures, use the reported seed and floor count in the game URL.
Floor indices start at zero. Keep failing seeds in the routine list with a
comment describing the defect.
