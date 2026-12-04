# SDD ledger — plan: `docs/superpowers/plans/2026-12-04-bazargan-offline-plan.md`

## Pre-flight

- Engine owns state transitions; UI calls the exported engine API.
- Board visuals use the approved cropped place assets from `games/bazargan/design/places`.
- Hub integration opens a standalone Bazargan route, while the service worker warms its shell and media for offline use.

## Tasks

- Task 1 — offline engine contract: complete (`tests/bazargan-engine.cjs` passes).
- Task 2 — responsive game shell: complete for the initial offline slice.
- Task 3 — PWA cache integration: complete (`tests/bazargan-pwa.cjs` passes).
- Task 4 — hub integration: complete (`tests/bazargan-hub.cjs` passes).

## Scope note

This delivery is the first playable offline slice: movement, warehouses, ruby purchases, turn flow, and simple AI are wired. Full Istanbul/Bazargan content such as bonus cards, mosque tiles, demand tiles, and richer encounter rules remains a follow-up slice.
