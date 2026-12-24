# ERP Guide (Vue 3 + TS)

Vue app behind a small Node server (`server/`). Read `README.md` for the folder map. Checks: `pnpm check`, then `pnpm build`.

## Save tokens

- Text task: open one file in `src/locales/<lang>/flows/<company>/<topic>.json`. Never read all of `locales/` or `content/`.
- Structure task: the matching file in `src/content/flows/`. Types are in `src/types/guide.ts`.
- Do not open `content/maps.json`, `content/icons.ts` or `map/art.ts` unless the drawing itself changes.

## Rules

- No text in components or in `content/`: use a key in `locales/en`.
- State comes from the address (`stores/guide.ts`). Navigate with its actions; do not add a second copy.
- `src/map/` has no Vue import. `src/content/` has no text.
- Roads in `maps.json` are floor positions, like the places. Roads of one person must not touch or cross; `tests/map.spec.ts` checks it.
- Movement: GSAP for the camera and the cargo, CSS for the rest. 150 to 400 ms, no loops, and respect reduced motion.
- Shared controls are Reka UI, wrapped once in `components/ui/`. Colours, corners, text sizes and shadows only
  from `tokens.css`; `tests/design.spec.ts` checks it.
- Access: `server/` decides, never the Vue app. Nothing from the guide may be sent without a session. Never read or print
  `.env`; tests bring their own code. No `VITE_` name for a secret.
- `server/` runs without a build step: only TypeScript that Node can strip, imports with `.ts`, no packages.
