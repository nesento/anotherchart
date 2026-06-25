# Annotations (pinned comments)

Annotations are **lettered flags** painted on the canvas and anchored to a point
on a series — like event markers in the classic Google Finance interface. The
flag's full comment is **not** rendered by the library: on hover/click you get a
callback with the data and you render the rich content in your own HTML.

## Defining flags

```ts
interface Annotation {
  id: string;          // unique
  datasetId: string;   // which series the flag's stem anchors to
  timestamp: string | number;  // x position
  label: string;       // short glyph drawn in the badge, e.g. "A"
  color?: string;      // badge background (default dark slate)
  textColor?: string;  // badge label color (default white)
  title?: string;      // passed to onMarkerActive (not drawn)
  body?: string;       // full comment — YOU render this
}
```

```ts
new TimelineChart('#chart', {
  datasets,
  annotations: [
    { id: 'a1', datasetId: 'sales', timestamp: '2026-01-20', label: 'A',
      color: '#16a34a', title: 'Campaign launch', body: 'Spring promo went live.' },
    { id: 'a2', datasetId: 'sales', timestamp: '2026-01-26', label: 'B',
      color: '#dc2626', title: 'Incident', body: 'Brief outage, resolved in 14 min.' },
  ],
});
```

The flag's stem anchors to the series' line at that timestamp (interpolated
between points if needed).

## Reacting to hover / click (the decoupled pattern)

Provide `onMarkerActive` (or subscribe to the `markerActive` event). You receive
an `AnnotationPayload` and render the comment however you like — a side panel,
popover, modal, toast:

```ts
interface AnnotationPayload {
  id: string;
  datasetId: string;
  label: string;
  title?: string;
  body?: string;
  anchor: { x: number; y: number }; // pixel position of the flag, for popovers
}

const chart = new TimelineChart('#chart', {
  datasets,
  annotations,
  onMarkerActive: (m) => {
    panel.innerHTML = `<h4>${m.label} · ${m.title}</h4><p>${m.body}</p>`;
    // place a popover at m.anchor.x / m.anchor.y if you want
  },
});

// Equivalent event API:
chart.on('markerActive', (m) => { /* ... */ });
```

Why decoupled? The canvas stays fast (flags are cheap to paint), and you keep
**full control of styling** for the comment UI — the library never imposes a
look on your content.

## Auto-stacking

Flags whose anchors fall within ~16px on the x-axis **stack vertically** so they
stay legible (e.g. two events on the same day appear one above the other), each
keeping its own color.

## Showing / hiding flags

Flags ride along with their series and can be toggled globally:

```ts
new TimelineChart('#chart', { datasets, annotations, showAnnotations: false }); // start hidden

chart.setAnnotationsVisible(true);   // toggle all flags on/off at runtime
```

**Legend-linked:** hiding a series via the chart legend hides that series'
flags too — they're tied to the data, not a separate layer.

## Replacing flags

```ts
chart.setAnnotations(newAnnotations); // repaints flags without rebuilding the chart
chart.getAnnotations();               // read-only copy
```

> Tip: if you have many annotations sharing a color, set it per-annotation for
> now. A global default is on the backlog — see the project notes.
