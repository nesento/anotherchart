import './site.css';

/**
 * Render the site header + breadcrumb into `#site-header`. Crumbs are page
 * titles from root to current, e.g. ['AnotherChart', 'TimelineChart']. Links use
 * relative paths so the site works under any GitHub Pages base path.
 */
export function renderHeader(crumbs: string[]): void {
  const header = document.querySelector<HTMLElement>('#site-header');
  if (!header) return;

  const toRoot = '../'.repeat(crumbs.length - 1) || './';
  const trail = crumbs
    .map((label, i) => {
      const last = i === crumbs.length - 1;
      if (last) return `<span class="crumb current">${label}</span>`;
      return `<a class="crumb" href="${toRoot}">${label}</a><span class="sep">›</span>`;
    })
    .join('');

  header.innerHTML = `
    <div class="bar">
      <a class="brand" href="${toRoot}">AnotherChart</a>
      <nav class="crumbs">${trail}</nav>
    </div>`;
}
