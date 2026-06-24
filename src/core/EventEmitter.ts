/**
 * Minimal typed event emitter. `Events` maps event name -> payload type, so
 * `on`/`emit` are fully type-checked. Shared by every chart via BaseChart.
 */
export class EventEmitter<Events extends Record<string, unknown>> {
  private readonly handlers: {
    [K in keyof Events]?: Set<(payload: Events[K]) => void>;
  } = {};

  on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void {
    (this.handlers[event] ??= new Set()).add(handler);
  }

  off<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void {
    this.handlers[event]?.delete(handler);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    this.handlers[event]?.forEach((handler) => handler(payload));
  }

  clear(): void {
    for (const key of Object.keys(this.handlers)) {
      delete this.handlers[key as keyof Events];
    }
  }
}
