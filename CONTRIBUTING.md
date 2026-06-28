# Contributing to AnotherChart

Thanks for your interest in improving AnotherChart! While the project isn't perfect (and I'm not a senior expert, so there may be some naive mistakes) contributions and feedback are always welcome. This guide explains how to set up the project, the conventions we follow, and the process for getting your changes merged.

## Code of conduct

Be respectful and constructive. We want a welcoming project for everyone.

## Getting set up

Requires **Node 18+** and npm.

```bash
git clone <your-fork-url>
cd anotherchart
npm install
```

Common commands:

```bash
npm run dev          # Vite dev server — http://localhost:5173 (demo) and /examples/
npm run dev:site     # the multi-page demo site (landing + per-chart pages)
npm test             # run the unit/integration tests (Vitest)
npm run test:watch   # tests in watch mode
npm run typecheck    # tsc --noEmit, strict
npm run build        # build the library to dist/ (ESM + UMD + .d.ts)
npm run build:site   # build the demo site to site-dist/ (deployed to GitHub Pages)
```

On Windows you can also use `npm run demo:start` / `npm run demo:stop` (or the
`scripts/*.cmd` wrappers) to run the demo without changing your execution policy.

## Project shape

AnotherChart is a **library of chart types** built on Chart.js. The structure
keeps each chart type isolated so a new one can be added without touching the
others:

```
src/
├── core/      BaseChart, EventEmitter, shared types   (every chart type)
├── shared/    pure, chart-agnostic helpers (time, color)
└── charts/
    └── timeline/   TimelineChart + data pipeline + scales + engine
        ├── navigator/     dual-canvas range selector
        └── annotations/   marker plugin + collision + hit-test
```

See [`docs/`](docs/README.md) for usage guides.

**Design philosophy:** AnotherChart is a *curated facade* over Chart.js — it
exposes a deliberate, opinionated subset, not the full Chart.js option surface.
New options should earn their place; prefer a small, well-typed API over breadth.

## Conventions

- **TypeScript, strict.** No `any` escapes where a real type is possible; the
  build runs `strict` plus `noUnusedLocals`/`noUnusedParameters`.
- **Keep the public surface small.** Every config option is forever — discuss
  before adding one.
- **Put pure logic in pure modules and unit-test it.** Math like scale
  allocation, tick thinning, collision stacking, hit-testing, and interpolation
  lives in side-effect-free files with focused tests — follow that pattern.
- **Comment the "why", not the "what."** Especially around Chart.js workarounds.
- **Match the surrounding style** (naming, formatting, comment density).

## Adding a first-class option

1. Add the field to the relevant config interface in
   `src/charts/timeline/types.ts` and export any new type from `src/index.ts`.
2. Thread it from the facade to the module that owns it; keep `render()`
   authoritative so the option survives data updates.
3. Give it a sensible default; the option should be omittable.
4. Put any math in a pure helper and unit-test it.
5. Document it in the README and the relevant `docs/` guide.

## Tests

Every change that touches logic should keep the suite green and, where it adds
behavior, include tests. Pure modules get focused unit tests; the facade has a
jsdom integration smoke test. Run `npm test` before opening a PR.

## Branch & PR workflow

1. Fork and create a topic branch: `feat/…`, `fix/…`, `docs/…`, `perf/…`,
   `chore/…`.
2. Make your change with tests + docs.
3. Ensure **all green**: `npm run typecheck && npm test && npm run build`.
4. Open a pull request using the template. Describe the change, link any issue,
   and include before/after screenshots for visual changes.
5. Keep PRs focused — one logical change per PR is easier to review.

### Commit messages

Use a short imperative summary (e.g. `fix: align navigator to plot area`),
optionally with a body explaining the why. Group related work into coherent
commits.

## Reporting bugs & requesting features

Use the [issue templates](.github/ISSUE_TEMPLATE). For bugs, a **minimal
reproduction** (config + data) is the single most helpful thing you can provide.

## License

By contributing, you agree that your contributions are licensed under the
project's [MIT License](LICENSE).
