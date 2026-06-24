import { EventEmitter } from './EventEmitter';

/**
 * Abstract base every chart type extends. Owns:
 *  - container resolution (selector string or element)
 *  - the typed event bus (on/off/emit)
 *  - the lifecycle contract (update/destroy)
 *
 * Adding a new chart type = extend this; you inherit events + lifecycle for free.
 */
export abstract class BaseChart<Events extends Record<string, unknown> = Record<string, never>> {
  protected readonly container: HTMLElement;
  private readonly emitter = new EventEmitter<Events>();

  constructor(target: HTMLElement | string) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) {
      throw new Error(`AnotherChart: container not found for "${String(target)}"`);
    }
    this.container = el as HTMLElement;
  }

  /** Subscribe to a chart event. Returns `this` for chaining. */
  on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): this {
    this.emitter.on(event, handler);
    return this;
  }

  /** Unsubscribe a previously registered handler. */
  off<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): this {
    this.emitter.off(event, handler);
    return this;
  }

  /** Emit an event to subscribers (internal use by subclasses). */
  protected emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    this.emitter.emit(event, payload);
  }

  /** Re-render after external state changes. */
  abstract update(): this;

  /** Tear down canvas, listeners, and any DOM this chart created. */
  abstract destroy(): void;

  /** Clear the event bus. Subclasses should call this from destroy(). */
  protected disposeEvents(): void {
    this.emitter.clear();
  }
}
