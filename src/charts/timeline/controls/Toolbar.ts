import type { RangePreset, ToggleButtonOptions } from '../types';

export interface ToolbarDeps {
  mount: HTMLElement;
  /** Range buttons, or null to hide the range row entirely. */
  presets: RangePreset[] | null;
  /** false hides the comments toggle; object customizes its text. */
  annotationsToggle: boolean | ToggleButtonOptions;
  /** false hides the range-selector toggle; object customizes its text. */
  navigatorToggle: boolean | ToggleButtonOptions;
  annotationsVisible: boolean;
  navigatorVisible: boolean;
  /** durationMs (null = full range / "Max"). */
  onSelectRange: (durationMs: number | null) => void;
  onToggleAnnotations: (visible: boolean) => void;
  onToggleNavigator: (visible: boolean) => void;
}

const BTN_BASE =
  'padding:4px 10px;border:1px solid #d1d5db;border-radius:6px;background:#fff;' +
  'cursor:pointer;font-size:0.8125rem;line-height:1.4;color:#374151;';
const BTN_ACTIVE = 'background:#1e293b;border-color:#1e293b;color:#fff;';

/**
 * Built-in top toolbar (request 1-3): a Google-Finance-style row of range
 * quick-select buttons on the left, and on/off toggles (comments, range
 * selector) on the right. Self-contained inline styles; elements also carry
 * `anotherchart-*` class names so consumers can restyle via CSS.
 */
export class Toolbar {
  private readonly mount: HTMLElement;
  private readonly rangeWrap: HTMLElement;
  private rangeButtons: HTMLButtonElement[] = [];

  private readonly annCfg: ToggleButtonOptions;
  private readonly navCfg: ToggleButtonOptions;
  private annBtn: HTMLButtonElement | null = null;
  private navBtn: HTMLButtonElement | null = null;
  private annVisible: boolean;
  private navVisible: boolean;

  private readonly onSelectRange: (durationMs: number | null) => void;
  private readonly onToggleAnnotations: (visible: boolean) => void;
  private readonly onToggleNavigator: (visible: boolean) => void;

  constructor(deps: ToolbarDeps) {
    this.mount = deps.mount;
    this.annVisible = deps.annotationsVisible;
    this.navVisible = deps.navigatorVisible;
    this.annCfg = typeof deps.annotationsToggle === 'object' ? deps.annotationsToggle : {};
    this.navCfg = typeof deps.navigatorToggle === 'object' ? deps.navigatorToggle : {};
    this.onSelectRange = deps.onSelectRange;
    this.onToggleAnnotations = deps.onToggleAnnotations;
    this.onToggleNavigator = deps.onToggleNavigator;

    this.mount.className = 'anotherchart-toolbar';
    this.mount.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:12px;' +
      'flex-wrap:wrap;margin-bottom:8px;';

    // Left: range presets.
    this.rangeWrap = document.createElement('div');
    this.rangeWrap.className = 'anotherchart-ranges';
    this.rangeWrap.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
    this.mount.appendChild(this.rangeWrap);
    this.setPresets(deps.presets);

    // Right: toggles.
    const toggles = document.createElement('div');
    toggles.className = 'anotherchart-toggles';
    toggles.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

    if (deps.annotationsToggle !== false) {
      this.annBtn = this.makeButton(this.annText(), () => {
        this.annVisible = !this.annVisible;
        this.paintToggle(this.annBtn!, this.annVisible, this.annText());
        this.onToggleAnnotations(this.annVisible);
      });
      this.paintToggle(this.annBtn, this.annVisible, this.annText());
      toggles.appendChild(this.annBtn);
    }

    if (deps.navigatorToggle !== false) {
      this.navBtn = this.makeButton(this.navText(), () => {
        this.navVisible = !this.navVisible;
        this.paintToggle(this.navBtn!, this.navVisible, this.navText());
        this.onToggleNavigator(this.navVisible);
      });
      this.paintToggle(this.navBtn, this.navVisible, this.navText());
      toggles.appendChild(this.navBtn);
    }

    this.mount.appendChild(toggles);
  }

  /** Rebuild the range buttons (e.g. after the data span changes). null hides them. */
  setPresets(presets: RangePreset[] | null): void {
    this.rangeWrap.replaceChildren();
    this.rangeButtons = (presets ?? []).map((preset, i) => {
      const btn = this.makeButton(preset.label, () => {
        this.setActiveRange(i);
        this.onSelectRange(preset.durationMs ?? null);
      });
      return btn;
    });
    this.rangeButtons.forEach((b) => this.rangeWrap.appendChild(b));
    // Default selection highlights the last preset ("Max" / full range).
    if (this.rangeButtons.length > 0) {
      this.setActiveRange(this.rangeButtons.length - 1);
    }
  }

  /** Clear any active range highlight (e.g. after a manual navigator drag). */
  clearActiveRange(): void {
    this.rangeButtons.forEach((b) => (b.style.cssText = BTN_BASE));
  }

  destroy(): void {
    this.mount.replaceChildren();
  }

  // --- internals ---

  private setActiveRange(index: number): void {
    this.rangeButtons.forEach((b, i) => {
      b.style.cssText = BTN_BASE + (i === index ? BTN_ACTIVE : '');
    });
  }

  private paintToggle(btn: HTMLButtonElement, on: boolean, text: string): void {
    btn.textContent = text;
    btn.style.cssText = BTN_BASE + (on ? BTN_ACTIVE : '');
    btn.setAttribute('aria-pressed', String(on));
  }

  private annText(): string {
    return this.annVisible
      ? this.annCfg.onText ?? this.annCfg.label ?? 'Comments'
      : this.annCfg.offText ?? this.annCfg.label ?? 'Comments';
  }

  private navText(): string {
    return this.navVisible
      ? this.navCfg.onText ?? this.navCfg.label ?? 'Range selector'
      : this.navCfg.offText ?? this.navCfg.label ?? 'Range selector';
  }

  private makeButton(text: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'anotherchart-btn';
    btn.textContent = text;
    btn.style.cssText = BTN_BASE;
    btn.addEventListener('click', onClick);
    return btn;
  }
}
