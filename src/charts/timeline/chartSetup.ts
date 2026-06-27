import {
  Chart,
  BarController,
  BarElement,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  TimeScale,
  Tooltip,
} from 'chart.js';
// Registers the date-fns time adapter so consumers never configure one.
import 'chartjs-adapter-date-fns';

/**
 * Register ONLY the Chart.js components the timeline chart uses, instead of
 * `...registerables` (which pulls in every controller — radar, pie, doughnut…).
 * This keeps consumers' Chart.js tree-shakeable. Side-effect import; idempotent.
 */
Chart.register(
  LineController,
  BarController,
  LineElement,
  PointElement,
  BarElement,
  TimeScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler, // for dataset `fill`
);
