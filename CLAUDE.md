# Personal OS: notes for AI coding assistants

Read [docs/developer-guide.md](docs/developer-guide.md) and [docs/adding-a-feature.md](docs/adding-a-feature.md) before changing code.

- Only build features that have been agreed with the owner (see docs/04-roadmap.md); record decisions in docs/decisions.md.
- Layers: `src/app` → `src/features/*` → `src/ui` and `src/core`. Features import each other only via their `index.ts(x)`; `ui/` never imports features or `core/db`; `domain/` is pure TypeScript.
- Database: never edit an existing `db.version()` block; add a new one with an upgrade test. Soft deletes only (`deletedAt`). New records spread `newRecordBase()`.
- Units: weights in kg, money in pence, calendar days as `YYYY-MM-DD`, instants as Unix ms.
- Styling: styled-components with tokens from `src/ui/theme.ts` (light + dark: every colour token exists in both); `$`-prefixed styling props; exported styled pieces go in `.ts` files.
- Before finishing: `npm run check` must pass; update the relevant docs and module README.
- The repo is public: never commit secrets, `.env` files or personal data.
