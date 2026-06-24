# Extensibility & the Chart.js Boundary

> Status: **design note.** The "first-class options" section describes how the
> library already works. The "escape hatches" section is a **proposal — not yet
> implemented.** It's recorded here so the decision is deliberate, not accidental.

AnotherChart is a **curated facade** over Chart.js, not a transparent passthrough.
Chart.js does the rendering, but consumers talk to our API — they don't (today)
reach the raw `Chart` instance or pass arbitrary Chart.js options.

That's a deliberate tradeoff: a small, safe, well-typed surface. The risk of any
wrapper is that it becomes a **ceiling** — something Chart.js can do that our API
can't express. This doc defines the two ways we extend past that ceiling, and
when to use each.

---

## Two ways to extend

### A. First-class options ("natural functions") — preferred

A capability that *should belong* to a timeline chart is added as a typed config
option and/or method, owned by us. It's discoverable, validated, documented, and
**locked in** as part of the chart's identity. The toolbar, navigator, auto
multi-Y-axis, annotations, and tick thinning are all examples.

This is the path for anything you want to be a permanent feature of the chart.

### B. Escape hatches — the long tail (proposed)

Chart.js is huge; we will never (and should never) surface all of it as
first-class options. For the long tail — a logarithmic axis, a bespoke tooltip
callback, `chartjs-plugin-zoom`, a custom animation — we expose seams that let
consumers reach Chart.js directly, without us mediating each feature.

---

## What's covered today

| Capability | Covered by our API? |
|---|---|
| Chart.js renders everything (no fork) | ✅ |
| Multi-dataset mixed line/bar on a time axis | ✅ first-class |
| Auto multi-Y-axis, shared tooltip | ✅ first-class |
| Navigator (range selector), subrange | ✅ first-class |
| Annotations (flags) + on/off | ✅ first-class |
| Toolbar (range presets + toggles) | ✅ first-class |
| Time-tick thinning | ✅ first-class |
| **Arbitrary Chart.js options** (log scale, tooltip callbacks, animations, …) | ❌ not yet — see escape hatches |
| **Extra Chart.js plugins** | ❌ not yet |
| **Direct access to the `Chart` instance** | ❌ not yet |

---

## Proposed escape hatches (NOT yet implemented)

### 1. `chartOptions` — deep-merge override (durable)

An optional config field deep-merged **over** our computed options, so consumers
can override or extend any Chart.js option we don't surface:

```ts
new TimelineChart('#c', {
  datasets,
  chartOptions: {
    scales: { y: { type: 'logarithmic' } },
    plugins: { tooltip: { callbacks: { label: (ctx) => `$${ctx.parsed.y}` } } },
  },
});
```

This is the **recommended** escape hatch: it survives re-renders because the
merge is reapplied every time we rebuild options.

> Implementation note: `ChartEngine.render()` rebuilds `options.scales` on each
> update. A `chartOptions` merge must be reapplied at the end of that rebuild so
> user overrides aren't clobbered. Merge depth matters — a shallow merge would
> drop our `scales.x` config.

### 2. `plugins` — extra Chart.js plugins

```ts
new TimelineChart('#c', { datasets, plugins: [zoomPlugin] });
```

Appended to our internal plugin list (the marker plugin) when the chart is built.

### 3. `getChartInstance()` — the raw instance (you're on your own)

```ts
const raw = chart.getChartInstance(); // the real Chart.js instance
raw?.resetZoom();
```

Maximum power, minimum safety. **Caveat:** imperative tweaks made directly on the
instance can be overwritten the next time our `render()` runs (e.g. after
`setDatasets`). Prefer `chartOptions` for anything that must persist.

---

## Decision rule: first-class vs escape hatch

When a new need appears, ask:

1. **Is it part of what a timeline chart *is*?** (zoom-by-range, annotations,
   axis behavior that most users want) → **first-class option.** Lock it in.
2. **Is it a niche or app-specific Chart.js tweak?** (one team's tooltip wording,
   an exotic scale) → **escape hatch.** Don't grow the core API for it.

When in doubt, start with the escape hatch; promote it to a first-class option
once the same need shows up repeatedly.

---

## Adding a first-class option (checklist)

So new "natural functions" land consistently:

1. **Type** — add the field to `TimelineConfig` (or a sub-options interface) in
   [`src/charts/timeline/types.ts`](src/charts/timeline/types.ts), and export any
   new type from [`src/index.ts`](src/index.ts).
2. **Plumb** — thread it from `TimelineChart` to the module that owns it
   (`ChartEngine`, `Navigator`, `Toolbar`, …). Keep `render()` authoritative so
   the option survives data updates.
3. **Default** — pick a sensible default; the option should be omittable.
4. **Pure core if possible** — put any math in a pure helper (like `ticks.ts`,
   `presets.ts`) and unit-test it without a canvas.
5. **Document** — add it to the README config table.

This keeps every locked-in option discoverable, typed, and testable — the same
shape as the options already shipped.
