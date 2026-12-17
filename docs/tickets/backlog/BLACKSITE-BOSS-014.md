# BLACKSITE-BOSS-014 — Turtle-tops / GLB export and Babylon playback

## Status

Backlog

## Dependencies

[BLACKSITE-BOSS-006](BLACKSITE-BOSS-006.md), [BLACKSITE-BOSS-008](BLACKSITE-BOSS-008.md), [BLACKSITE-BOSS-009](BLACKSITE-BOSS-009.md), [BLACKSITE-BOSS-010](BLACKSITE-BOSS-010.md), [BLACKSITE-BOSS-011](BLACKSITE-BOSS-011.md), [BLACKSITE-BOSS-012](BLACKSITE-BOSS-012.md), [BLACKSITE-BOSS-013](BLACKSITE-BOSS-013.md)

## Objective and requirements

Export the textured rig and all approved clips as one GLB. Record Blender version, export options, axes, scale, source location and a clip manifest.

Use the [boss production guide](../../BOSS_PRODUCTION.md) and [Turtle-tops reference](../../TURTLE_TOPS.md).

## Acceptance criteria and validation

- [ ] Reimport into a clean Babylon preview. Verify every named clip, material, emissive channel, skeleton, transition and contact pose. Compare with Blender captures.
- [ ] Test missing clips, loading failure, pause, resume, disposal and repeated reloads. Check for duplicate textures, skeletons or animation groups.
- [ ] Attach the study or preview and record human feedback before the next dependent pass.
