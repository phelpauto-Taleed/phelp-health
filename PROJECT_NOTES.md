# Phelp Health Project — Rebuild Notes

## Ground rules (apply to every step of the rebuild, stated once here)

1. Never modify anything under `/legacy-reference/`. It is read-only, forever.
2. Never invent a feature. Every module must be built from what's documented
   in the feature inventory, not assumed.
3. One module per session. Don't let a Django session drift into Flutter
   work or vice versa.
4. Build + test after every step. No batching.
5. Small commits, one concern each.

## Structure

- `legacy-reference/` — frozen snapshot of the original Motoko/Caffeine
  codebase (also preserved as the `legacy-motoko-reference` branch and
  `legacy-final-motoko` tag). Read-only reference for feature inventory.
- `backend/` — new Django backend (to be built).
- `app/` — new Flutter app (to be built).
