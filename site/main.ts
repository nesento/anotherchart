import { renderHeader } from './shared/nav';
import { projects, type ProjectEntry } from './shared/registry';

renderHeader(['AnotherChart']);

const app = document.querySelector<HTMLElement>('#app');
if (app) {
  app.appendChild(hero());
  for (const project of projects) app.appendChild(projectSection(project));
}

function hero(): HTMLElement {
  const el = document.createElement('div');
  el.className = 'hero';
  el.innerHTML = `
    <h1>AnotherChart</h1>
    <p>A modular, multi-chart-type visualization library built on Chart.js.
    Pick a chart type below to see live demos with copy-paste code and data.</p>`;
  return el;
}

function projectSection(project: ProjectEntry): HTMLElement {
  const el = document.createElement('section');
  el.className = 'project';

  const cards = project.charts
    .map((c) => {
      const planned = c.status !== 'live';
      const badge = planned ? '<span class="badge">planned</span>' : '<span class="badge">live</span>';
      const cls = `card ${planned ? 'planned' : 'live'}`;
      const href = planned ? '#' : c.href;
      return `
        <a class="${cls}" href="${href}">
          <div class="title">${c.title} ${badge}</div>
          <p class="blurb">${c.blurb}</p>
        </a>`;
    })
    .join('');

  el.innerHTML = `
    <h2>${project.title}</h2>
    <p>${project.blurb}</p>
    <div class="cards">${cards}</div>`;
  return el;
}
