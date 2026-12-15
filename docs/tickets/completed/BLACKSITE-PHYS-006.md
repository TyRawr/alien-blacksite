# BLACKSITE-PHYS-006 — Authored platforms, ramps and stairs

## Status

Complete

## Scope and acceptance

After PHYS-005, add optional static traversal in Entry using translated
room data shared by Rapier and Babylon. Walk and sprint up and down,
stand and jump on raised surfaces, land and fall from edges. Preserve
containment, combat, the shared tick and a clear ground route to Combat.
Keep navigation planar. Vaulting and aiming revisions remain separate.

## Completion report

Entry now has a 0.75-unit platform with a convex ramp and two treads.
Rapier uses actual-height sweeps for surfaces, keeps the perimeter and
gates blocking and checks downward travel before accepting support.
Blocked sprint contact and false grounding beside the deck were found
and corrected during testing.

Updated game-core room, templates, validation and player, physics movement
and room colliders, renderer scene and player, template, traversal,
room collider, scene and flashlight tests, architecture, system docs,
roadmap and project handoff.

Automated acceptance passed. All 191 tests in 29 files, strict TypeScript,
game and probe production builds and git diff --check passed. Existing
Vite size warnings remain. No lint script is configured.

Only Entry uses these surfaces. Ramps rise along +X. Enemy navigation
and gameplay proximity checks remain planar. Pointer projection stays
at Y = 0 until PHYS-008. Browser feel and visuals await review.

## Human validation

Run `npm run dev`. Find the blue-green platform in Entry. Walk and sprint
across both ways, stop on the slope, jump on and beside the deck and step
off a high edge. Check for smooth descent, stable footing, no midair jump
and no Energy drain when blocked. Confirm Combat remains accessible by
the ground route. After approval, scope PHYS-007.

Human validation passed. User approved PHYS-006 and authorized PHYS-007.
