
>> "* **Open Question:** Should the library natively structure the interactive comment tooltips inside the HTML DOM as highly styleable CSS components, or should the comment boxes be painted directly on the Canvas as static layouts? *(Current recommendation: Use DOM overlays for absolute flexibility in look and feel).*" - to reply, the idea is to have a list of letters with the timeline and it has to be opverlapped properly - what I need to handle is the selection or mouse on top -like in the old Google Finance - full comment will be handled in a separate HTML components

>> reply 

Thank you for clarifying this design detail. Decoupling the **visual anchor (the flag canvas layer)** from the **actual message payload (a separate HTML component layout)** matches how Google Finance handles rich data without cluttering the canvas matrix.

Below is the specific design specification for the **Marker Overlay & Interactive Target Component**, isolated and formatted to integrate directly into your existing PRD.

---

### Component Specification: Interactive Marker Overlay

#### 1. Core Architectural Strategy

To achieve pixel-perfect hit zones without writing complex Canvas vector calculations, the system will implement a **Canvas-Driven Mathematical Mapping Layer**. The flags will be rendered directly onto the Canvas to prevent DOM performance overhead during scrolling/zooming. However, interactive hover states will be intercepted via Chart.js event hooks and routed out to a separate, semantic HTML DOM container (e.g., a modern slide-out panel, side rail, or customizable modal drawer).

```
┌────────────────────────────────────────────────────────┐
│               Main Canvas Render Loop                  │
│  • Computes chronological Coordinates (X, Y)           │
│  • Paints Flag Shapes (Stems, Letters A-K)             │
└──────────────────────────┬─────────────────────────────┘
                           │ (Mouse Hover Detected)
                           ▼
┌────────────────────────────────────────────────────────┐
│           Chart.js `afterEvent` Hook Layer            │
│  • Maps cursor pixel location to active Flag index     │
└──────────────────────────┬─────────────────────────────┘
                           │ (Dispatches Event / Callback)
                           ▼
┌────────────────────────────────────────────────────────┐
│           Decoupled UI Layer (HTML DOM Component)      │
│  • Receives payload: { letter: "D", comment: "..." }   │
│  • Handles rich styling, styling transitions via CSS  │
└────────────────────────────────────────────────────────┘

```

#### 2. Functional Requirements for Flag Interaction & Stacking

* **FR-4.1 (Static Flag Coordinates):** The custom plugin must use `chart.scales.x.getPixelForValue(event.timestamp)` to determine the precise horizontal axis point. The vertical base of the flag's stem must align perfectly with the dataset plot line coordinate ($Y$).
* **FR-4.2 (Anti-Collision Layout):** If multiple distinct events share the same date or occur within a horizontal proximity of $\le 16\text{px}$, the visual engine must calculate a vertical stacking multiplier:
$$\text{Flag } Y_{\text{offset}} = Y_{\text{base}} - (\text{Index} \times \text{FlagHeight})$$


*Example:* Flags **H** and **I** in the reference image stack cleanly on top of each other while sharing a singular horizontal coordinate anchor.
* **FR-4.3 (Geometric Hit-Zone Interception):** Because the canvas contains no native DOM object nodes, the plugin's `afterEvent` mouse listener must handle custom bounding-box calculations. A flag is considered "targeted" or "hovered" if:
$$\lvert X_{\text{mouse}} - X_{\text{flag}} \rvert \le 10\text{px} \quad \text{AND} \quad Y_{\text{flag\_top}} \le Y_{\text{mouse}} \le Y_{\text{flag\_bottom}}$$


* **FR-4.4 (Interface Callback Dispatch):** On a verified hover or click event, the charting engine must suppress default line tooltips, extract the internal event metadata object (e.g., `{ id: "marker_24", label: "D", title: "...", body: "..." }`), and pass it to an external developer-defined callback method:
```typescript
onMarkerActive?: (markerData: AnnotationPayload) => void;

```



#### 3. Technical Risks & Implementation Rules

* **Cursor State Mutation:** When the bounding box loop yields a matching flag collision during a `mousemove` event, the wrapper framework must automatically modify the canvas cursor interface style to `cursor: pointer` to maintain standard accessibility cues.
* **Redraw Optimization:** To prevent performance issues, hovering over flags should never force a re-render of the entire historical line graph array. Instead, state manipulation should happen completely on your external HTML component wrapper via native UI reactivity.