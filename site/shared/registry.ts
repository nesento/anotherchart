// The site's navigation tree. Adding a chart type or another project is a data
// edit here plus a page under site/<chart>/ — nothing else changes.

export type PageStatus = 'live' | 'planned';

export interface ChartEntry {
  id: string;
  title: string;
  /** Relative href from the site root (e.g. 'timeline/'). '#' for not-yet-built. */
  href: string;
  status: PageStatus;
  blurb: string;
}

export interface ProjectEntry {
  id: string;
  title: string;
  blurb: string;
  charts: ChartEntry[];
}

export const projects: ProjectEntry[] = [
  {
    id: 'anotherchart',
    title: 'AnotherChart',
    blurb: 'A modular, multi-chart-type visualization library built on Chart.js.',
    charts: [
      {
        id: 'timeline',
        title: 'TimelineChart',
        href: 'timeline/',
        status: 'live',
        blurb:
          'Multi-series time-series — mixed line/bar, automatic dual Y-axis, a range navigator, and pinned annotations.',
      },
      {
        id: 'sankey',
        title: 'SankeyChart',
        href: '#',
        status: 'planned',
        blurb: 'Flow / Sankey diagram. Planned — drops into src/charts/sankey/.',
      },
    ],
  },
  // Add more projects here as the site grows.
];
