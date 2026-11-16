import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  RadialLinearScale,
  SubTitle,
  Title,
  Tooltip,
} from 'chart.js';

// vue-chartjs registers controllers only, so the studio registers the scales,
// elements and plugins used by every supported chart type itself.
Chart.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Filler,
  Legend,
  Title,
  SubTitle,
  Tooltip,
);

export { Chart };
export type { ChartConfiguration, ChartOptions } from 'chart.js';
