# BLACKSITE-ART-005 — Player damage feedback
Status: Awaiting Human Validation

Add a red screen border glow, hurt groan and player hit reaction on damage.

encounter.ts exposes cumulative damage before pickup healing. main.ts
triggers the red HUD border (hud.css), synthesized groan (combat-audio.ts)
and flinch (renderer/player.ts, robot.ts and player-model.ts).
The 320 ms reaction blends with movement. The glow yields to results and
the groan has a 340 ms cooldown to avoid stacking on rapid hits.

34 focused tests passed across main, scene, robot, player-model, aim and
combat audio. Type and diff checks passed. Human review pending.
Take a swipe while sprinting and a spit hit while firing. Check the red
border fades back to blue during sprint, aim feels stable and the groan is
audible over enemy sounds. Dodge a swipe to confirm no damage cues.
