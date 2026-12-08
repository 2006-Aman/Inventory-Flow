import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  ArrowsClockwise,
  CalendarBlank,
  ChartBar,
  ChartPieSlice,
  Coins,
  ListNumbers,
  Package,
  ShoppingBag,
  Tag,
  TrendUp,
  Trophy
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { getProducts } from '../api/productApi.js';
import { getSales } from '../api/salesApi.js';
import { getChartPalette } from '../utils/chartTheme.js';
import { convertCurrency, formatCurrency, getCurrencySymbol } from '../utils/helpers.js';
import '../utils/chartTheme.js';
import '../styles/analytics.css';

const CATEGORY_COLORS = ['#38bdf8', '#34d399', '#a78bfa', '#fbbf24', '#fb7185', '#22d3ee'];

function getStock(p) {
  return Number(p?.currentStock ?? p?.stock ?? 0);
}

function getSaleProdId(s) {
  if (!s?.productId) return '';
  return typeof s.productId === 'object'
    ? String(s.productId._id || s.productId.id || '')
    : String(s.productId);
}

export default function AnalyticsPage() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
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

  const kpis = useMemo(() => {
    const valuation = products.reduce(
      (sum, p) => sum + Number(p.costPrice ?? p.price ?? 0) * getStock(p),
      0
    );
    const totalStock = products.reduce((sum, p) => sum + getStock(p), 0);
    const totalUnitsSold = sales.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
    const turnover = totalStock > 0 ? (totalUnitsSold / totalStock).toFixed(1) : '0.0';
    const avgUnits = sales.length > 0 ? (totalUnitsSold / sales.length).toFixed(2) : '0.00';

    const catRev = new Map();
    sales.forEach((s) => {
      const prod = productMap.get(getSaleProdId(s));
      const cat = prod?.category || s.category || 'General';
      catRev.set(cat, (catRev.get(cat) || 0) + getSaleRevenue(s));
    });
    let topCategory = '—';
    let bestRev = -1;
    catRev.forEach((rev, cat) => {
      if (rev > bestRev) {
        bestRev = rev;
        topCategory = cat;
      }
    });

    return { valuation, turnover, topCategory, avgUnits };
  }, [products, sales, productMap, getSaleRevenue]);

  const dayOfWeekData = useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    sales.forEach((s) => {
      if (!s.date) return;
      const d = new Date(s.date);
      if (d >= cutoff) {
        totals[d.getDay()] += convertCurrency(getSaleRevenue(s));
      }
    });
    return {
      labels: dayNames,
      datasets: [
        {
          label: `Revenue (${currency})`,
          data: totals.map((v) => Number(v.toFixed(2))),
          backgroundColor: 'rgba(56, 189, 248, 0.72)',
          borderColor: '#38bdf8',
          borderWidth: 1,
          borderRadius: 8
        }
      ]
    };
  }, [sales, getSaleRevenue, currency]);

  const revenueOrdersData = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        rev: 0,
        orders: 0
      });
    }
    sales.forEach((s) => {
      if (!s.date) return;
      const key = String(s.date).slice(0, 7);
      const m = months.find((item) => item.key === key);
      if (m) {
        m.rev += convertCurrency(getSaleRevenue(s));
        m.orders += 1;
      }
    });
    return {
      labels: months.map((m) => m.label),
      datasets: [
        {
          label: `Revenue (${currency})`,
          data: months.map((m) => Number(m.rev.toFixed(2))),
          backgroundColor: 'rgba(167, 139, 250, 0.7)',
          borderRadius: 8,
          yAxisID: 'y'
        },
        {
          label: 'Orders',
          data: months.map((m) => m.orders),
          backgroundColor: 'rgba(52, 211, 153, 0.75)',
          borderRadius: 8,
          yAxisID: 'y1'
        }
      ]
    };
  }, [sales, getSaleRevenue, currency]);

  const stockHealthCounts = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let critical = 0;
    let out = 0;
    products.forEach((p) => {
      const stock = getStock(p);
      const safety = Number(p.safetyStock ?? 0);
      const rop = Number(p.reorderPoint || p.minimumStock || 5);
      if (stock === 0) out++;
      else if (safety > 0 && stock <= safety) critical++;
      else if (stock <= rop) low++;
      else inStock++;
    });
    return { inStock, low, critical, out };
  }, [products]);

  const topCategories = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const cat = p.category || 'General';
      const cur = map.get(cat) || { name: cat, products: 0, unitsSold: 0, revenue: 0 };
      cur.products += 1;
      map.set(cat, cur);
    });
    sales.forEach((s) => {
      const prod = productMap.get(getSaleProdId(s));
      const cat = prod?.category || s.category || 'General';
      const cur = map.get(cat) || { name: cat, products: 0, unitsSold: 0, revenue: 0 };
      cur.unitsSold += Number(s.quantity || 0);
      cur.revenue += getSaleRevenue(s);
      map.set(cat, cur);
    });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [products, sales, productMap, getSaleRevenue]);

  return (
    <MainLayout title="Inventory Analytics">
      <div className="analytics-page">
        <div className="analytics-subheader">
          <p className="analytics-subtext">
            {loading
              ? 'Aggregating inventory valuation, turnover, and category performance...'
              : 'Deep-dive operational analytics across stock health, weekly sales cadence, and category revenue.'}
          </p>
          <span className="pulse-badge">
            <span className="pulse-dot" /> Live Analytics Engine
          </span>
        </div>

        <div className="kpi-grid-4">
          <div className="kpi-card border-cyan">
            <div className="kpi-head">
              <span className="kpi-title">Inventory Valuation</span>
              <div className="kpi-icon-box cyan"><Coins size={18} /></div>
            </div>
            <strong className="kpi-value">{formatCurrency(kpis.valuation)}</strong>
            <span className="kpi-sub"><Tag size={12} /> Total stock value at cost price</span>
          </div>

          <div className="kpi-card border-green">
            <div className="kpi-head">
              <span className="kpi-title">Stock Turnover</span>
              <div className="kpi-icon-box green"><ArrowsClockwise size={18} /></div>
            </div>
            <strong className="kpi-value">{kpis.turnover}x</strong>
            <span className="kpi-sub"><TrendUp size={12} /> Units sold / current stock</span>
          </div>

          <div className="kpi-card border-purple">
            <div className="kpi-head">
              <span className="kpi-title">Top Category</span>
              <div className="kpi-icon-box purple"><Trophy size={18} /></div>
            </div>
            <strong className="kpi-value text-ellipsis">{kpis.topCategory}</strong>
            <span className="kpi-sub"><ChartBar size={12} /> Highest revenue category</span>
          </div>

          <div className="kpi-card border-yellow">
            <div className="kpi-head">
              <span className="kpi-title">Avg Units / Order</span>
              <div className="kpi-icon-box yellow"><Package size={18} /></div>
            </div>
            <strong className="kpi-value">{kpis.avgUnits}</strong>
            <span className="kpi-sub"><ShoppingBag size={12} /> Quantity per transaction</span>
          </div>
        </div>

        <div className="middle-grid">
          <div className="panel-card">
            <div className="panel-head">
              <div>
                <h3 className="panel-title"><CalendarBlank size={18} /> Sales by Day of Week</h3>
                <p className="panel-sub">Revenue patterns across Sunday to Saturday (Last 90 days).</p>
              </div>
              <span className="tag-badge">PATTERN</span>
            </div>
            <div className="chart-container">
              <Bar
                data={dayOfWeekData}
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
              <div>
                <h3 className="panel-title"><ChartBar size={18} /> Revenue vs. Orders</h3>
                <p className="panel-sub">Monthly comparison over the last 6 months.</p>
              </div>
              <span className="tag-badge">MONTHLY</span>
            </div>
            <div className="chart-container">
              <Bar
                data={revenueOrdersData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { labels: { color: palette.textColor } } },
                  scales: {
                    x: { ticks: { color: palette.textColor }, grid: { display: false } },
                    y: { position: 'left', ticks: { color: palette.textColor }, grid: { color: palette.gridColor }, beginAtZero: true },
                    y1: { position: 'right', ticks: { color: '#34d399' }, grid: { drawOnChartArea: false }, beginAtZero: true }
                  }
                }}
              />
            </div>
          </div>
        </div>

        <div className="bottom-grid">
          <div className="panel-card">
            <div className="panel-head">
              <div>
                <h3 className="panel-title"><ChartPieSlice size={18} /> Stock Health Distribution</h3>
                <p className="panel-sub">Share of catalog items grouped by inventory status.</p>
              </div>
              <span className="tag-badge">STOCK SHARE</span>
            </div>
            <div className="doughnut-content">
              <div className="doughnut-chart-box">
                <Doughnut
                  data={{
                    labels: ['In Stock', 'Low Stock', 'Critical', 'Out of Stock'],
                    datasets: [
                      {
                        data: [
                          stockHealthCounts.inStock,
                          stockHealthCounts.low,
                          stockHealthCounts.critical,
                          stockHealthCounts.out
                        ],
                        backgroundColor: ['#34d399', '#fbbf24', '#fb923c', '#f87171'],
                        borderWidth: 0
                      }
                    ]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '66%',
                    plugins: { legend: { display: false } }
                  }}
                />
              </div>
              <div className="legend-box">
                <div className="legend-item">
                  <span className="legend-dot green" /> In Stock ({stockHealthCounts.inStock})
                </div>
                <div className="legend-item">
                  <span className="legend-dot yellow" /> Low Stock ({stockHealthCounts.low})
                </div>
                <div className="legend-item">
                  <span className="legend-dot orange" /> Critical ({stockHealthCounts.critical})
                </div>
                <div className="legend-item">
                  <span className="legend-dot red" /> Out of Stock ({stockHealthCounts.out})
                </div>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-head">
              <div>
                <h3 className="panel-title"><ListNumbers size={18} /> Top Categories</h3>
                <p className="panel-sub">Catalog breakdown by revenue and volume.</p>
              </div>
              <span className="tag-badge">RANKING</span>
            </div>
            <div className="table-wrapper">
              <table className="category-table">
                <thead>
                  <tr>
                    <th>CATEGORY</th>
                    <th className="text-center">PRODUCTS</th>
                    <th className="text-center">UNITS SOLD</th>
                    <th className="text-right">REVENUE</th>
                  </tr>
                </thead>
                <tbody>
                  {topCategories.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: '#64748b' }}>
                        No category data available.
                      </td>
                    </tr>
                  ) : (
                    topCategories.map((cat, idx) => (
                      <tr key={cat.name}>
                        <td>
                          <span className="cat-cell-name">
                            <span
                              className="cat-color-dot"
                              style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                            />
                            {cat.name}
                          </span>
                        </td>
                        <td className="text-center">{cat.products}</td>
                        <td className="text-center">{cat.unitsSold}</td>
                        <td className="text-right cat-revenue-text">{formatCurrency(cat.revenue)}</td>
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
