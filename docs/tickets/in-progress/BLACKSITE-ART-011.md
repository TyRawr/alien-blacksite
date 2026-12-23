# ART-011 — Laboratory floors and hidden routes

**Status** Awaiting Human Validation

Panelled floors with grates, occasional buttons, branching guidance to the next room and concealed dead-end rewards.

## Implementation and validation

- src/renderer/deck.ts and scene.ts add tiled diffuse and normal maps with panel seams, vents, decorative amber buttons and square labyrinths. Ground collision and aiming stay flat.
- src/renderer/trails.ts and src/main.ts draw a cyan route through open doors to the floor objective. Physarum-inspired thinner amber branches connect to existing optional loot rooms. Static scenery appears within three units of the threshold and stays revealed. Generation, rewards and encounter timing are unchanged.
- 36 tests passed across src/renderer/{trails,scene,aim}.test.ts and src/expedition.test.ts. Scoped strict TypeScript and git diff --check passed. Both modules served locally.
- Play with ?seed=11&floors=1. Follow cyan arrows around cover, inspect grates and relief with the flashlight, then follow amber marks at two junctions. Check reveal timing, backtracking, loot and combat readability. Visual quality and performance await review.

## Revision — continuous panel route

Replace the cyan vector and arrows with a sequence of floor panels matching wall bay size and styling.

- deck.ts and laboratory.ts now share the 2.6-unit target bay width. scene.ts and trails.ts place lighter steel panels with paired grooves and teal trim directly on the ground along the main path. Removed cyan arrows and line. Amber side clues remain.
- 33 tests passed across renderer trails, scene and aim, including diagonal panel continuity and removal of the route mesh. Scoped strict TypeScript and git diff --check passed. Local server returned HTTP 200.
- On seed 11 follow lighter panels from spawn through each doorway. Check contrast under the flashlight, panel scale near walls and continuity around cover. Exact seams vary with room dimensions and doorway splits. Visual review pending.

## Revision — align light floor panels with doorways

Snap both sides of each main route threshold to the same door edges and maintain an edge-connected light path.

- deck.ts fits floor spans between jambs and keeps turns inward. trails.ts routes through centered entry points. Steam stays centered on the resized grates.
- trails.test.ts caught an extra lit tile beside a rotated door on seed 3. Corrected the turn and verified exact mesh edges across main doors on both floors of seeds 3, 11 and 42. All 36 targeted trails, steam, scene and aim tests passed, along with scoped strict TypeScript and git diff --check.
- Review seeds 3 and 11 in motion. Follow light panels through rotated doors and check that amber side clues remain distinct. Visual review pending.

## Revision — seed 1234 side route

Human review found a dashed orange line instead of light floor panels in the first enemy room.

- Reproduced the service-trace mesh on seed 1234. Removed dashed overlays from trails.ts and passed side routes through scene.ts to deck.ts for the same light panels as the main route. Optional rooms retain proximity reveal.
- trails.test.ts verifies the first encounter fork and light panel colors, plus all open threshold edges across both floors on seeds 3, 11, 42 and 1234. All 37 targeted trails, scene, aim and steam tests passed. Scoped strict TypeScript and git diff --check passed.
- Review ?seed=1234 in the first enemy room. Follow the light fork through the optional doorway and confirm the reveal and absence of dashes. Visual check pending.
