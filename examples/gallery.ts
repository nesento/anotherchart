import './style.css';
import type { Example } from './examples';
import type { DataPoint } from '../src/index';

/** Render a list of examples into `app` as cards with Preview / Code / Data tabs. */
export function renderGallery(app: HTMLElement, examples: Example[]): void {
  for (const ex of examples) app.appendChild(buildSection(ex));
}

function buildSection(ex: Example): HTMLElement {
  const section = document.createElement('section');
  section.className = 'example';
  section.id = ex.id;

  const head = document.createElement('div');
  head.className = 'example-head';
  const h2 = document.createElement('h2');
  h2.textContent = ex.title;
  const desc = document.createElement('p');
  desc.className = 'desc';
  desc.textContent = ex.description;
  head.append(h2, desc);
  section.appendChild(head);

  const preview = panel();
  const codePanel = panel();
  const dataPanel = panel();

  const codeEl = codeBlock(ex.initialCode);
  codePanel.appendChild(codeEl.pre);
  dataPanel.appendChild(codeBlock(formatData(ex.data)).pre);

  const bar = document.createElement('div');
  bar.className = 'tabbar';
  const tabs: Array<[string, HTMLElement]> = [
    ['Preview', preview],
    ['Code', codePanel],
    ['Data', dataPanel],
  ];
  tabs.forEach(([name, p], i) => {
    if (i === 0) p.classList.add('active');
    const b = document.createElement('button');
    b.className = 'tab' + (i === 0 ? ' active' : '');
    b.textContent = name;
    b.addEventListener('click', () => {
      bar.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      section.querySelectorAll('.panel').forEach((pp) => pp.classList.remove('active'));
      b.classList.add('active');
      p.classList.add('active');
    });
    bar.appendChild(b);
  });

  const panels = document.createElement('div');
  panels.className = 'panels';
  panels.append(preview, codePanel, dataPanel);

  section.append(bar, panels);

  ex.render(preview, { setCode: (c) => (codeEl.code.textContent = c) });

  return section;
}

function panel(): HTMLElement {
  const p = document.createElement('div');
  p.className = 'panel';
  return p;
}

function codeBlock(text: string): { pre: HTMLPreElement; code: HTMLElement } {
  const pre = document.createElement('pre');
  pre.className = 'code';
  const code = document.createElement('code');
  code.textContent = text;
  pre.appendChild(code);
  return { pre, code };
}

/** Render the example data as readable JS arrays, truncating long series. */
function formatData(data: Record<string, DataPoint[]>): string {
  const HEAD = 6;
  return Object.entries(data)
    .map(([name, points]) => {
      const head = points
        .slice(0, HEAD)
        .map((p) => `  { timestamp: ${JSON.stringify(p.timestamp)}, value: ${p.value} },`)
        .join('\n');
      const more = points.length > HEAD ? `\n  // … ${points.length.toLocaleString()} points total` : '';
      return `const ${name} = [\n${head}${more}\n];`;
    })
    .join('\n\n');
}
