import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  ArrowUpRight,
  Calendar,
  CalendarBlank,
  ChartPieSlice,
  ChatCenteredText,
  Cube,
  CurrencyDollar,
  DownloadSimple,
  Info,
  Package,
  Receipt,
  Scales,
  ShoppingCart,
  TrendUp,
  Trophy
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { getProducts } from '../api/productApi.js';
import { getSales } from '../api/salesApi.js';
import { getChartPalette } from '../utils/chartTheme.js';
import { convertCurrency, formatCurrency, getCurrencySymbol } from '../utils/helpers.js';
import '../utils/chartTheme.js';
import '../styles/reports.css';

const CHART_COLORS = ['#38bdf8', '#34d399', '#a78bfa', '#fbbf24', '#fb7185', '#22d3ee'];

function formatDateInput(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getSaleProdId(s) {
  if (!s?.productId) return '';
  return typeof s.productId === 'object'
    ? String(s.productId._id || s.productId.id || '')
    : String(s.productId);
}

export default function ReportsPage() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preset, setPreset] = useState('30');
  const [fromDate, setFromDate] = useState(() =>
    formatDateInput(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
  );
  const [toDate, setToDate] = useState(() => formatDateInput(new Date()));
  const [isLight, setIsLight] = useState(() =>
    typeof document !== 'undefined' && document.body.classList.contains('theme-light')
  );

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [prods, salesList] = await Promise.all([
        getProducts().catch(() => []),
        getSales().catch(() => [])
      ]);
      setProducts(Array.isArray(prods) ? prods : []);
      setSales(Array.isArray(salesList) ? salesList : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onTheme = (e) => {
      if (typeof e.detail?.isLight === 'boolean') setIsLight(e.detail.isLight);
    };
    window.addEventListener('themechange', onTheme);
    return () => window.removeEventListener('themechange', onTheme);
  }, []);

  const palette = useMemo(() => getChartPalette(isLight), [isLight]);
  const currency = getCurrencySymbol();

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(String(p.id || p._id), p));
    return map;
  }, [products]);

  const getSaleRevenue = useCallback(
    (s) => {
      if (!s) return 0;
      if (Number.isFinite(Number(s.totalAmount)) && Number(s.totalAmount) > 0) {
        return Number(s.totalAmount);
      }
      const prod = productMap.get(getSaleProdId(s));
      const price = Number(s.sellingPrice ?? s.price ?? prod?.price ?? 0);
      return Number(s.quantity || 0) * price;
    },
    [productMap]
  );

  const getSaleProfit = useCallback(
    (s) => {
      if (!s) return 0;
      if (Number.isFinite(Number(s.profit))) return Number(s.profit);
      const prod = productMap.get(getSaleProdId(s));
      const sell = Number(s.sellingPrice ?? s.price ?? prod?.price ?? 0);
      const cost = Number(s.costPrice ?? prod?.costPrice ?? 0);
      return Number(s.quantity || 0) * (sell - cost);
    },
    [productMap]
  );

  const applyPreset = (range) => {
    setPreset(range);
    const today = new Date();
    if (range === 'all') {
      setFromDate('');
      setToDate('');
      return;
    }
    const days = Number(range);
    setFromDate(formatDateInput(new Date(today.getTime() - days * 24 * 60 * 60 * 1000)));
    setToDate(formatDateInput(today));
  };

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      if (!s.date) return !fromDate && !toDate;
      const dStr = String(s.date).slice(0, 10);
      if (fromDate && dStr < fromDate) return false;
      if (toDate && dStr > toDate) return false;
      return true;
    });
  }, [sales, fromDate, toDate]);

  const kpis = useMemo(() => {
    const totalRevenue = filteredSales.reduce((sum, s) => sum + getSaleRevenue(s), 0);
    const netProfit = filteredSales.reduce((sum, s) => sum + getSaleProfit(s), 0);
    const totalOrders = filteredSales.length;
    const unitsSold = filteredSales.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
    const aov = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    return { totalRevenue, netProfit, totalOrders, unitsSold, aov };
  }, [filteredSales, getSaleRevenue, getSaleProfit]);

  const dailyRevenueData = useMemo(() => {
    const map = new Map();
    filteredSales.forEach((s) => {
      if (!s.date) return;
      const key = String(s.date).slice(0, 10);
      map.set(key, (map.get(key) || 0) + convertCurrency(getSaleRevenue(s)));
    });
    const keys = [...map.keys()].sort().slice(-20);
    return {
      labels: keys.length ? keys.map((k) => k.slice(5)) : ['No Data'],
      datasets: [
        {
          label: `Daily Revenue (${currency})`,
          data: keys.length ? keys.map((k) => Number(map.get(k).toFixed(2))) : [0],
          backgroundColor: 'rgba(56, 189, 248, 0.72)',
          borderColor: '#38bdf8',
          borderWidth: 1,
          borderRadius: 6
        }
      ]
    };
  }, [filteredSales, getSaleRevenue, currency]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    filteredSales.forEach((s) => {
      const prod = productMap.get(getSaleProdId(s));
      const cat = prod?.category || s.category || 'General';
      map.set(cat, (map.get(cat) || 0) + getSaleRevenue(s));
    });
    return [...map.entries()]
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [filteredSales, productMap, getSaleRevenue]);

  const monthlyBreakdown = useMemo(() => {
    const map = new Map();
    filteredSales.forEach((s) => {
      if (!s.date) return;
      const key = String(s.date).slice(0, 7);
      const cur = map.get(key) || { month: key, orders: 0, units: 0, revenue: 0, profit: 0 };
      cur.orders += 1;
      cur.units += Number(s.quantity || 0);
      cur.revenue += getSaleRevenue(s);
      cur.profit += getSaleProfit(s);
      map.set(key, cur);
    });
    return [...map.values()].sort((a, b) => b.month.localeCompare(a.month));
  }, [filteredSales, getSaleRevenue, getSaleProfit]);

  const topProducts = useMemo(() => {
    const map = new Map();
    filteredSales.forEach((s) => {
      const pid = getSaleProdId(s) || s.productName || 'unknown';
      const prod = productMap.get(getSaleProdId(s));
      const cur = map.get(pid) || {
        name: s.productName || prod?.name || 'Product',
        units: 0,
        revenue: 0,
        profit: 0
      };
      cur.units += Number(s.quantity || 0);
      cur.revenue += getSaleRevenue(s);
      cur.profit += getSaleProfit(s);
      map.set(pid, cur);
    });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [filteredSales, productMap, getSaleRevenue, getSaleProfit]);

  const handleExportCsv = () => {
    const headers = ['Product', 'Units Sold', 'Revenue', 'Net Profit'];
    const rows = topProducts.map((p) =>
      [
        `"${p.name.replace(/"/g, '""')}"`,
        p.units,
        p.revenue.toFixed(2),
        p.profit.toFixed(2)
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `business_report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout title="Business Reports">
      <div className="reports-page">
        <div className="reports-subheader">
          <p className="reports-subtext">
            {loading
              ? 'Compiling financial performance and profit margin reports...'
              : 'Track business performance, profit margins, and sales trends over custom date ranges.'}
          </p>
          <button type="button" className="btn-export-report" onClick={handleExportCsv}>
            <DownloadSimple size={16} /> Export CSV Report
          </button>
        </div>

        <div className="filter-card">
          <div className="date-pickers">
            <div className="date-input-group">
              <label htmlFor="fromDate"><Calendar size={14} /> FROM</label>
              <input
                id="fromDate"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setPreset('custom');
                  setFromDate(e.target.value);
                }}
              />
            </div>
            <span className="to-text">TO</span>
            <div className="date-input-group">
              <label htmlFor="toDate"><Calendar size={14} /> TO</label>
              <input
                id="toDate"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setPreset('custom');
                  setToDate(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="preset-pills">
            {[
              { id: '30', label: '30 Days' },
              { id: '90', label: '90 Days' },
              { id: 'all', label: 'All Time' }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`pill-btn${preset === item.id ? ' active' : ''}`}
                onClick={() => applyPreset(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="kpi-grid-5">
          <div className="kpi-card border-cyan">
            <div className="kpi-head">
              <span className="kpi-title">Total Revenue</span>
              <div className="kpi-icon-box cyan"><CurrencyDollar size={18} /></div>
            </div>
            <strong className="kpi-value">{formatCurrency(kpis.totalRevenue)}</strong>
            <span className="kpi-sub"><Info size={12} /> Gross sales in range</span>
          </div>

          <div className="kpi-card border-green">
            <div className="kpi-head">
              <span className="kpi-title">Net Profit</span>
              <div className="kpi-icon-box green"><TrendUp size={18} /></div>
            </div>
            <strong className="kpi-value text-green">{formatCurrency(kpis.netProfit)}</strong>
            <span className="kpi-sub"><ArrowUpRight size={12} /> Revenue minus cost</span>
          </div>

          <div className="kpi-card border-purple">
            <div className="kpi-head">
              <span className="kpi-title">Total Orders</span>
              <div className="kpi-icon-box purple"><ChatCenteredText size={18} /></div>
            </div>
            <strong className="kpi-value">{kpis.totalOrders}</strong>
            <span className="kpi-sub"><Receipt size={12} /> Sales transactions</span>
          </div>

          <div className="kpi-card border-darkpurple">
            <div className="kpi-head">
              <span className="kpi-title">Units Sold</span>
              <div className="kpi-icon-box darkpurple"><Package size={18} /></div>
            </div>
            <strong className="kpi-value">{kpis.unitsSold}</strong>
            <span className="kpi-sub"><Cube size={12} /> Total item quantity</span>
          </div>

          <div className="kpi-card border-yellow">
            <div className="kpi-head">
              <span className="kpi-title">Avg Order Value</span>
              <div className="kpi-icon-box yellow"><Scales size={18} /></div>
            </div>
            <strong className="kpi-value">{formatCurrency(kpis.aov)}</strong>
            <span className="kpi-sub"><ShoppingCart size={12} /> Revenue / Orders</span>
          </div>
        </div>

        <div className="middle-grid">
          <div className="panel-card">
            <div className="panel-head">
              <h3 className="panel-title"><TrendUp size={18} /> Daily Revenue Trend</h3>
              <span className="tag-badge">TIMELINE</span>
            </div>
            <div className="chart-container">
              <Bar
                data={dailyRevenueData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { ticks: { color: palette.textColor }, grid: { display: false } },
                    y: { ticks: { color: palette.textColor }, grid: { color: palette.gridColor }, beginAtZero: true }
                  }
                }}
              />
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-head">
              <h3 className="panel-title"><ChartPieSlice size={18} /> Revenue by Category</h3>
              <span className="tag-badge">SHARE</span>
            </div>
            <div className="doughnut-content">
              <div className="doughnut-chart-box">
                <Doughnut
                  data={{
                    labels: categoryBreakdown.length
                      ? categoryBreakdown.map((c) => c.name)
                      : ['No Data'],
                    datasets: [
                      {
                        data: categoryBreakdown.length
                          ? categoryBreakdown.map((c) => Number(convertCurrency(c.revenue).toFixed(2)))
                          : [1],
                        backgroundColor: categoryBreakdown.length
                          ? categoryBreakdown.map((_, idx) => CHART_COLORS[idx % CHART_COLORS.length])
                          : ['#334155'],
                        borderWidth: 0
                      }
                    ]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '64%',
                    plugins: { legend: { display: false } }
                  }}
                />
              </div>
              <div className="legend-box">
                {categoryBreakdown.length === 0 ? (
                  <span style={{ color: '#64748b', fontSize: 13 }}>No category data</span>
                ) : (
                  categoryBreakdown.map((cat, idx) => (
                    <div className="legend-item" key={cat.name}>
                      <span
                        className="legend-color-box"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span>
                        {cat.name} ({formatCurrency(cat.revenue)})
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bottom-grid">
          <div className="panel-card">
            <div className="panel-head">
              <h3 className="panel-title"><CalendarBlank size={18} /> Monthly Breakdown</h3>
              <span className="tag-badge">SUMMARY</span>
            </div>
            <div className="table-wrapper">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>MONTH</th>
                    <th className="text-center">ORDERS</th>
                    <th className="text-center">UNITS</th>
                    <th className="text-right">REVENUE</th>
                    <th className="text-right">PROFIT</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: '#64748b' }}>
                        No sales in selected date range.
                      </td>
                    </tr>
                  ) : (
                    monthlyBreakdown.map((m) => (
                      <tr key={m.month}>
                        <td className="prod-name-bold">{m.month}</td>
                        <td className="text-center">{m.orders}</td>
                        <td className="text-center">{m.units}</td>
                        <td className="text-right">{formatCurrency(m.revenue)}</td>
                        <td className="text-right text-profit">{formatCurrency(m.profit)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-head">
              <h3 className="panel-title"><Trophy size={18} /> Top Products</h3>
              <span className="tag-badge">RANKING</span>
            </div>
            <div className="table-wrapper">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th className="text-center">UNITS</th>
                    <th className="text-right">REVENUE</th>
                    <th className="text-right">PROFIT</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: '#64748b' }}>
                        No product sales in selected range.
                      </td>
                    </tr>
                  ) : (
                    topProducts.map((p) => (
                      <tr key={p.name}>
                        <td className="prod-name-bold">{p.name}</td>
                        <td className="text-center">{p.units}</td>
                        <td className="text-right">{formatCurrency(p.revenue)}</td>
                        <td className="text-right text-profit">{formatCurrency(p.profit)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
