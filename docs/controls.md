# Navigator & toolbar

Two optional controls for navigating time: the **navigator** (a range-selector
strip) and the **toolbar** (range presets + on/off toggles).

## Navigator (range selector)

A compact strip below the chart showing 100% of the data. Drag its **handles**
to resize the visible window, or drag the **window body** to pan — both drive
the main chart's visible range. It also shows a minimal time axis and
**auto-aligns its plot edges to the main chart's plot area** (so the handles sit
under the data, not under the Y-axis).

```ts
new TimelineChart('#chart', { datasets, navigator: true });
```

### Options

```ts
new TimelineChart('#chart', {
  datasets,
  navigator: {
    height: 80,                              // strip height in px (default 72)
    handleColor: '#2563eb',
    initialRange: ['2026-01-10', '2026-01-20'], // start zoomed to this window
  },
});
```

## Programmatic zoom

These work with or without the navigator (the navigator handles stay in sync):

```ts
chart.setSubrange('2026-01-10', '2026-01-20'); // set the visible window by timestamp
chart.applyLastRange(7 * 24 * 60 * 60 * 1000); // show the last 7 days of data
chart.resetSubrange();                          // back to the full range
```

## Toolbar

A Google-Finance-style row above the chart: range quick-select buttons on the
left, on/off toggles on the right.

```ts
new TimelineChart('#chart', { datasets, toolbar: true }); // all defaults
```

`toolbar: true` shows intelligent range presets, a comments toggle, and a
range-selector toggle. Configure any of them:

```ts
new TimelineChart('#chart', {
  datasets,
  toolbar: {
    // Range buttons. Each shows the last `durationMs` of data.
    // Omit for intelligent defaults from the data span (always includes "Max").
    // Pass `false` to hide the range row entirely.
    rangePresets: [
      { label: '1W', durationMs: 7 * 86_400_000 },
      { label: '1M', durationMs: 30 * 86_400_000 },
      { label: 'Max' },                 // no durationMs => full range
    ],

    // Comments on/off button. `false` hides it; an object customizes the text.
    annotationsToggle: { onText: 'Hide comments', offText: 'Show comments' },

    // Range-selector (navigator) on/off button. `false` hides it.
    navigatorToggle: { label: 'Range selector' },
  },
});
```

### Intelligent default presets

When you don't pass `rangePresets`, buttons are derived from the data span — only
ladder entries shorter than the span are shown, and **"Max" is always present**.
A 30-day series yields `1D · 1W · Max`; a 400-day series yields
`1D · 1W · 1M · 3M · 6M · 1Y · Max`.

### Toggle text

- `{ label: 'Comments' }` — static label with an active-state highlight.
- `{ onText: 'Hide comments', offText: 'Show comments' }` — text swaps per state.
- `false` — hide the button.

> **Note:** enabling `navigatorToggle` implies a navigator exists to toggle, so
> the toolbar will create the navigator even if you didn't set `navigator: true`.

## Styling the toolbar

Toolbar elements carry `anotherchart-*` class names (`anotherchart-toolbar`,
`anotherchart-ranges`, `anotherchart-toggles`, `anotherchart-btn`) for targeting.
The buttons also ship sensible inline defaults.
