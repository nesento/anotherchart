// Small DOM helpers shared by the example definitions.

export function chartBox(): HTMLDivElement {
  const d = document.createElement('div');
  d.className = 'chart';
  return d;
}

export function makeSelect(
  label: string,
  options: string[],
  initial: string,
  onChange: (value: string) => void,
): HTMLElement {
  const wrap = document.createElement('label');
  wrap.className = 'ctl';
  wrap.append(`${label} `);

  const sel = document.createElement('select');
  for (const o of options) {
    const opt = document.createElement('option');
    opt.value = o;
    opt.textContent = o;
    if (o === initial) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.addEventListener('change', () => onChange(sel.value));

  wrap.appendChild(sel);
  return wrap;
}

export function controlBar(...controls: HTMLElement[]): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'controls';
  for (const c of controls) bar.appendChild(c);
  return bar;
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
