import { Line } from 'react-chartjs-2';
import {
  Bell,
  ChartBar,
  Cube,
  CurrencyDollar,
  Heartbeat,
  Money,
  Pulse,
  ShoppingBag,
  Target,
  TrendUp,
  Warning,
  XCircle
} from '@phosphor-icons/react';
import { formatCurrency, formatNumber } from '../../utils/helpers.js';

function MiniSparkline({ data, color }) {
  const safeData = data.length >= 2 ? data : [0, ...data, 0];
  return (
    <div className="mini-sparkline" style={{ width: 68, height: 26 }}>
      <Line
        data={{
          labels: safeData.map((_, i) => i),
          datasets: [
            {
              data: safeData,
              borderColor: color,
              borderWidth: 2,
              tension: 0.4,
              pointRadius: 0,
              fill: false
            }
          ]
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } },
          animation: false
        }}
      />
    </div>
  );
}

export default function DashboardKpiGrid({ kpis }) {
  const cards = [
    {
      label: 'Total Products',
      value: formatNumber(kpis.totalProducts),
      sub: `${formatNumber(kpis.totalStock)} total units`,
      tone: 'blue',
      color: '#38bdf8',
      sparkline: kpis.dailyOrders,
      icon: Cube
    },
    {
      label: 'Inventory Value',
      value: formatCurrency(kpis.inventoryValue),
      sub: 'at cost valuation',
      subGreen: true,
      tone: 'green',
      color: '#34d399',
      sparkline: kpis.dailyRev,
      icon: CurrencyDollar
    },
    {
      label: "Today's Sales",
      value: formatCurrency(kpis.todaysRevenue),
      sub: `${kpis.todaysCount} orders today`,
      tone: 'purple',
      color: '#a78bfa',
      sparkline: kpis.dailyRev,
      icon: ChartBar
    },
    {
      label: '30-Day Revenue',
      value: formatCurrency(kpis.revenue30d),
      sub: 'rolling 30d window',
      subGreen: true,
      tone: 'yellow',
      color: '#fbbf24',
      sparkline: kpis.dailyRev,
      icon: TrendUp
    },
    {
      label: '30-Day Profit',
      value: formatCurrency(kpis.profit30d),
      sub: 'net margin',
      subGreen: true,
      tone: 'green',
      color: '#34d399',
      sparkline: kpis.dailyRev,
      icon: Money
    },
    {
      label: 'Avg Daily Demand',
      value: `${formatNumber(kpis.avgDailyDemand)} units`,
      sub: '30-day velocity',
      subGreen: true,
      tone: 'blue',
      color: '#38bdf8',
      sparkline: kpis.dailyUnits,
      icon: Pulse
    },
    {
      label: 'Orders Logged',
      value: `${formatNumber(kpis.ordersLogged)} orders`,
      sub: 'all-time transactions',
      tone: 'darkpurple',
      color: '#818cf8',
      sparkline: kpis.dailyOrders,
      icon: ShoppingBag
    },
    {
      label: 'Forecast Accuracy',
      value: kpis.forecastAccuracy,
      sub: '7-day hybrid engine',
      tone: 'cyan',
      color: '#22d3ee',
      sparkline: kpis.dailyUnits,
      icon: Target
    },
    {
      label: 'Items Running Low',
      value: kpis.lowStock,
      sub: 'below reorder point',
      subGreen: true,
      tone: 'yellow',
      color: '#fbbf24',
      sparkline: [kpis.lowStock, kpis.lowStock],
      icon: Warning
    },
    {
      label: 'Out Of Stock',
      value: kpis.outOfStock,
      sub: 'zero inventory',
      tone: 'red',
      color: '#ef4444',
      sparkline: [kpis.outOfStock, kpis.outOfStock],
      icon: XCircle
    },
    {
      label: 'Upcoming Reorders',
      value: kpis.upcomingReorders,
      sub: 'ready to reorder',
      tone: 'orange',
      color: '#fb923c',
      sparkline: [kpis.upcomingReorders, kpis.upcomingReorders],
      icon: Bell
    },
    {
      label: 'Business Health',
      value: `${kpis.healthPct}%`,
      sub: 'healthy stock ratio',
      tone: 'green',
      color: '#34d399',
      sparkline: [kpis.healthPct, kpis.healthPct],
      icon: Heartbeat
    }
  ];

  return (
    <div className="kpi-grid-12">
      {cards.map(({ label, value, sub, subGreen, tone, color, sparkline, icon: Icon }) => (
        <div className="kpi-mini-card" key={label}>
          <div className="kpi-top">
            <div className={`kpi-icon-box ${tone}`}>
              <Icon size={20} />
            </div>
            <div className="kpi-meta">
              <span className="kpi-lbl">{label}</span>
              <span className="kpi-main-val">{value}</span>
            </div>
          </div>
          <div className="kpi-bottom">
            <span className={`kpi-sub-text${subGreen ? ' green' : ''}`}>{sub}</span>
            <MiniSparkline data={sparkline} color={color} />
          </div>
        </div>
      ))}
    </div>
  );
}
