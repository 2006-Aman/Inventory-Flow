import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Title,
  Tooltip
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

export function getChartPalette(isLight) {
  return {
    textColor: isLight ? '#475569' : '#94a3b8',
    strongText: isLight ? '#0f172a' : '#f8fafc',
    gridColor: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)',
    tooltipBg: isLight ? '#ffffff' : '#0f172a',
    tooltipTitle: isLight ? '#0f172a' : '#f8fafc',
    tooltipBody: isLight ? '#334155' : '#cbd5e1',
    tooltipBorder: isLight ? '#cbd5e1' : '#334155'
  };
}
