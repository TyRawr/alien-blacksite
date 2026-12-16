# BLACKSITE-DEPLOY-001 — Isolate portfolio assets

Status: Awaiting Human Validation

Serve the game’s built files under /alien-extract/ to avoid portfolio asset collisions.

Renamed src/assets, updated hud.css, player-model.ts, its test and README,
and configured vite.config.ts to emit dist/alien-extract.
Production build and all six player-model tests passed.
After deployment, proxy /alien-extract/:path* to the same path on the game
host and verify the game, cursor and robot load through the portfolio.
