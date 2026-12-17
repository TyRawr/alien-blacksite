# BLACKSITE-BAL-001 — Enemy damage
Status: Awaiting Human Validation

Increase both enemy damage values. Three Spitter hits should kill a full
health unarmored player without healing.

Updated enemies.ts and ENEMY_AI.md. Spitter damage is 35 and Crawler damage
is 20 before armor. Updated attacks.test.ts and enemy-shots.test.ts.
33 targeted combat tests passed, including three actual projectile hits.
Verify balance at 100 HP without armor or healing. Expect 65, 30, then
0 HP against spit and five hits to defeat against swipes.

Checkpoint validation exposed a traversal fixture dying on the return walk after the damage increase. Added armor in facility.test.ts for that route only. All six facility tests passed with the original movement and spawn assertions.
