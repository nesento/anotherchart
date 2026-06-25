/**
 * Minimal headless shims so Chart.js can construct and "render" under jsdom,
 * which implements neither a 2D canvas context nor ResizeObserver/matchMedia.
 * Enough to exercise the facade's wiring without a real GPU/canvas.
 */

function makeContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const noop = (): void => {};
  // Default style props so Chart.js's reads return sane values.
  const target: Record<string, unknown> = {
    canvas,
    fillStyle: '#000',
    strokeStyle: '#000',
    font: '10px sans-serif',
    lineWidth: 1,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    lineDashOffset: 0,
    globalCompositeOperation: 'source-over',
    direction: 'ltr',
  };
  const special: Record<string, unknown> = {
    measureText: () => ({ width: 8 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createPattern: () => ({}),
    getLineDash: () => [],
    setLineDash: noop,
    getImageData: () => ({ data: new Uint8ClampedArray() }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    isPointInPath: () => false,
    isPointInStroke: () => false,
  };

  // Known methods/props resolve from target/special; anything else is a noop.
  return new Proxy(target, {
    get: (t, prop: string) => special[prop] ?? (prop in t ? t[prop] : noop),
    set: (t, prop: string, value) => {
      t[prop] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

let installed = false;

export function installCanvasShims(): void {
  if (installed) return;
  installed = true;

  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
  ): CanvasRenderingContext2D {
    return makeContext(this);
  } as unknown as HTMLCanvasElement['getContext'];

  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;

  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }
}
