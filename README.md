# ERP Guide

A map of the company that shows how work moves through the ERP, step by step: 58 cases, 12 people, their rights.

Vue 3, TypeScript, Vite, Pinia, Vue Router, Vue I18n, Reka UI, GSAP. A small Node server asks for
an access code before it sends anything. There is no ERP connection.

## Run

```bash
pnpm install
pnpm new-code # makes .env with a random access code
pnpm dev      # http://localhost:5173
pnpm check    # format, lint, types, tests
pnpm build    # dist/
pnpm start    # the real server, http://127.0.0.1:4173
```

Needs Node 22.18 or newer.

## Access code

- **See the code:** open `.env`. **Change it:** edit `ACCESS_CODE` and start again. Everybody must then enter the new code.
- **Never put `dist/` on a plain web server or a CDN.** Only `pnpm start` and the Vercel build ask for the code.
- The server does not start without `ACCESS_CODE` and `SESSION_SECRET`. All settings are in `.env.example`.
- It needs its own address with https in front, for example a Cloudflare Tunnel. To try it without https on this computer,
  set `ALLOW_HTTP=true`.
- Behind a proxy, set `CLIENT_IP_HEADER`. Without it all visitors count as one, and 5 wrong codes make everybody wait.
- 5 wrong codes: wait 1 minute, then 2, 4, up to 1 hour. A visitor stays in for 12 hours (`SESSION_HOURS`).
- It is one code for all: it does not tell who is reading. Change it when somebody should lose access.

### On Vercel

`vercel.json` runs `pnpm build:vercel`: all files go inside one function, so Vercel has no open file to hand out.
Set `ACCESS_CODE` and `SESSION_SECRET` in Settings, Environment Variables, then redeploy. Without them the site answers 503. Each running copy of the function counts wrong codes for itself, so use a long random code. Old deployments keep their
own address and stay as they were: delete the ones made before the access code worked.

## Where things are

| Folder                    | What                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/content/`            | Cases, map and rights. No text here                                                              |
| `src/locales/<language>/` | All text. Same keys in each language; a missing text shows in English                            |
| `src/map/`                | Plain TypeScript: drawing, label placement, camera path. No Vue                                  |
| `src/stores/`             | `guide` (what is open, read from the address), `player` (autoplay), `settings` (theme, language) |
| `src/composables/`        | Camera, step story, zoom and drag, text lookup                                                   |
| `src/components/`         | `sidebar/`, `map/`, `panel/`, and shared controls in `ui/`                                       |
| `src/assets/styles/`      | `tokens.css` (all design values), `controls.css` (buttons, fields), `base.css`                   |
| `server/`                 | Access code, sessions, limits, file server. `page/` is the access page with its own text         |

## Change content

- **Text:** edit the file of its topic in `src/locales/en/flows/`.
- **New case:** add it to `src/content/flows/<company>/<topic>.json` and its text, with the same `id`, to
  `src/locales/en/flows/<company>/<topic>.json`. `pnpm test` reports a missing text or a wrong road.
- **New language:** add a folder in `src/locales/` and one line in `src/i18n/index.ts`.

## Good to know

- The numbers in the cases are examples.
- `src/content/rights.json` is a copy from the test site, read on 24 December 2026. It does not update itself.
- Khmer covers every text. A person who works with the ERP still has to review it.
- TypeScript stays on 6.0: `vue-tsc` and `typescript-eslint` do not run on 7 yet.
