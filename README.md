# BLACKSITE

The Babylon.js prototype opens expedition preparation for a generated two-floor run.
Rapier 3D handles movement. Use Node.js 24 with npm and a browser
with WebGL and WebAssembly support.

## Local development

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The root URL draws a fresh seed on each load
in development and production. Select your gear and press **Deploy**.
Clear the required fights, stand on the blue lift ring and press E.
On floor two, clear the route and Final, then press E on the green ring.

Move with WASD or arrow keys. Aim with the mouse, fire with left click and
reload with R. Shift dashes along movement or facing. Space jumps. Use 1–4
to switch weapons, F for a blade strike, Tab for inventory and Escape for settings.

## Music

Preparation and results share the menu mix. Deploy and Restart rewind the
exploration loop. Floor changes and the pause menu keep the raid mix playing.
If the browser blocks autoplay, click or press a key to start audio. Settings
has separate Menu music, Raid music and Menu sounds controls.

Keep source tracks in `src/audio/music/` by use, such as `exploration/` and
`menu/`. The placeholder in `exploration/dark-sci-fi.mp3` currently serves both
modes. Import tracks through Vite so production builds include the audio files.

## Playtest options

Append options to the game URL, for example `?fixed=1&cheat=1&hitboxes=1`.

| Option | Effect |
| --- | --- |
| `?fixed=1` | Load the original three-room facility, overriding the seed. |
| `?cheat=1` | Fill the backpack before preparation. Equip gear to free space. |
| `?hitboxes=1` | Draw collision shapes and attack traces during play. |
| `?seed=3` | Try a short first floor with one required fight. |
| `?seed=11&floors=1` | Replay the six-room single-floor expedition. |
| `?seed=random` | Draw a fresh seed. Use the HUD number with `?seed=NUMBER` to replay. |
| `?room=entry&rotation=90` | Preview a rotated room in development, overriding map selection. |

Match generator and content versions (G and C) and floor count for replays.
Combat and drops can vary. Try seeds 42 and 12345 for different layouts.

**Hitbox colors** — Cyan marks the player, magenta marks enemies and green
marks solids. Red shows enemy projectile segments and Crawler reach, dim
during windup and bright during the swipe. Yellow shows player melee,
projectile segments and grenade blasts. Orange traces the last active flame
pulse. Melee and blast outlines show maximum reach before cover checks and
can briefly outlast damage.

## Restart and recovery

From the report, choose **Prepare Expedition** to edit gear or **Restart Expedition**
to reuse the current kit. Both keep the seed and return to floor one. The stash,
secured kit and market balances last until the page reloads.
Invalid seeds or failed startup generation load the fixed map with a HUD
warning. If the lift fails, the current floor stays playable. Press E to retry.

Append `/physics/`
to the server origin for the isolated Rapier 3D checks. Use **Run again**
to repeat the connected facility checks and flat-ground trials. The game does not load this experiment.
Stop the server with Ctrl+C.

## Validation

For routine changes, run only tests covering the affected behavior and
its direct interactions. Skip automated tests for documentation-only edits.
Reserve the full suite for larger builds that integrate changes across
multiple systems.

- `npm test -- src/game-core/inventory.test.ts` checks inventory behavior.
- `npm test -- src/game-core/inventory.test.ts src/game-core/outcome.test.ts`
  also checks expedition outcomes when a change affects both.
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


## Player model

The [robot](docs/previews/robot.webp) is the default player. Its animated
mounts show the current weapon, installed optic and phase chip, helmet,
vest, boots, core and relays. See the [equipped robot](docs/previews/robot-rifle.png).

Use `?robot=0` for the original Meshy comparison model with pistol support.
This option loads `src/alien-extract/player.glb` on demand. This runtime copy keeps
the supplied Meshy rig and clips with embedded textures limited to 1024 px.
To regenerate it from the original local `player.glb`, use
`npx @gltf-transform/cli@4.5.1 resize player.glb src/alien-extract/player.glb --width 1024 --height 1024`.
The original file is unnecessary for normal builds.

The Meshy renderer blends the in-place Idle and Running clips. The stride in
`src/renderer/player-model.ts` controls world units per running cycle without
changing movement speed. The character and yellow indicator face the pointer even
while moving. The renderer blends the forward run with sideways steps
and a backward jog based on travel relative to aim.
