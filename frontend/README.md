# WorkSim web

The frontend of WorkSim, an AI-powered virtual work-experience platform. The plan is `docs/spec/UI_FRONTEND_PLAN.md`, and `UI_PROGRESS.md` says what is built.

## Start

Needs Node.js 22 (`.nvmrc`), pnpm and, for the visual tests, Docker.

```bash
fnm use
pnpm install
pnpm exec playwright install
pnpm dev
```

`/dev/design-system` shows every component. Set `NEXT_PUBLIC_DEV_TOOLS=1` in `.env.local` to open it.

## Check

`pnpm verify` runs everything that has to be green before a push: types, lint, import boundaries, unit tests, browser tests, visual tests and bundle budgets.

| Command                   | Runs                                              |
| ------------------------- | ------------------------------------------------- |
| `pnpm test:unit`          | Vitest                                            |
| `pnpm test:e2e`           | Playwright in four projects, without visual tests |
| `pnpm test:visual`        | Compares the screenshots with the baselines       |
| `pnpm test:visual:update` | Writes the baselines                              |

## Visual baselines

Text looks slightly different on every operating system, so the screenshots in `tests/visual/__screenshots__` are made in one place: the official Playwright Docker image with the version of `@playwright/test` in `package.json`. Both commands above start it, and nothing else can write a baseline: without the image, Playwright does not even see the visual specs.

1. Start Docker Desktop.
2. Run `pnpm test:visual:update`, for a part of them with `-g`, for example `pnpm test:visual:update -g landing`.
3. Look at every changed image before you commit it.

A new version of `@playwright/test` brings a new image. Write all baselines again in the same commit.
