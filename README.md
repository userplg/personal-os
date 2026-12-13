# Personal OS

An iOS-first personal operating system: separate but connected modules for **Food**, **Gym**, **Breakdance**, **Daily Learning**, **Tasks** and **Goals & Progress**.

> **Status:** Home, Gym Logger v1, Food (meal prep) v1, Breakdance v1 and Daily Learning v1 built and in testing. An installable, offline-first PWA for the iPhone Home Screen and Windows.

## For developers: start here

```powershell
npm install
npm run dev      # http://localhost:5173
npm run check    # typecheck + lint + tests + build (what CI runs)
```

1. **[Developer guide](docs/developer-guide.md)**: the big picture, folder map, layers, data flow, data model and class diagrams (~20 min).
2. **[User flows](docs/user-flows.md)**: every screen and journey as flowcharts and state diagrams.
3. **[Adding a feature](docs/adding-a-feature.md)**: where code goes, the workflow, worked examples and a PR checklist.

```mermaid
flowchart LR
    app["src/app<br/>router + tab bar"] --> features["src/features<br/>gym, food, breakdance, learning, settings…"]
    features --> ui["src/ui<br/>light/dark themes + components"]
    features --> core["src/core<br/>database, settings, activity log"]
    core --> idb[("IndexedDB<br/>on the device")]
```

Each code area has its own README: [`src/core`](src/core/README.md) · [`src/ui`](src/ui/README.md) · [`src/features/gym`](src/features/gym/README.md) · [`src/features/food`](src/features/food/README.md) · [`src/features/breakdance`](src/features/breakdance/README.md) · [`src/features/learning`](src/features/learning/README.md).

## Stack

Vite · React · TypeScript (strict) · React Router · **Dexie** (IndexedDB) · Zod · **styled-components** (light + dark themes) · vite-plugin-pwa · Vitest + Testing Library · Sentry (optional) · GitHub Actions · Cloudflare Workers (static assets, plus a small Worker + D1 for the daily learning reminder, see docs/reminders.md). Later: sync.

## Project documentation

| Doc                                                             | Contents                                                |
| --------------------------------------------------------------- | ------------------------------------------------------- |
| [Developer guide](docs/developer-guide.md)                      | How the code works, with diagrams                       |
| [User flows](docs/user-flows.md)                                | Screens, journeys, lifecycles                           |
| [Adding a feature](docs/adding-a-feature.md)                    | Recipe and checklist                                    |
| [Development](docs/development.md)                              | Commands, testing on iPhone, environment variables      |
| [Deployment](docs/deployment.md)                                | Hosting, installing on iPhone/Windows, device checklist |
| [01 — Product vision & requirements](docs/01-product-vision.md) | Vision, principles, requirements, technical challenges  |
| [02 — Architecture & stack](docs/02-architecture.md)            | Stack choices, layering, offline strategy, security     |
| [03 — Database design](docs/03-database-design.md)              | Conventions, current and planned tables                 |
| [04 — Roadmap & MVP](docs/04-roadmap.md)                        | Phases, MVP scope, postponed features                   |
| [05 — Open questions](docs/05-open-questions.md)                | Decisions made and still open                           |
| [Decision log](docs/decisions.md)                               | Architecture decisions and why                          |

## Working agreements

- Build one agreed stage at a time; no unagreed features.
- Production quality: typed, tested, reviewed via PRs.
- Offline first; personal data stays private and exportable.
- Important technical decisions are recorded in the decision log.
