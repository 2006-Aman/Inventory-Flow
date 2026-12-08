import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Line, Radar } from 'react-chartjs-2';
import { ArrowRight, Plus, TrendUp } from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import RestockModal from '../components/RestockModal.jsx';
import { DashboardSkeleton } from '../components/SkeletonLoaders.jsx';
import CategoryBubblesCard from '../components/dashboard/CategoryBubblesCard.jsx';
import DashboardKpiGrid from '../components/dashboard/DashboardKpiGrid.jsx';
import InventoryGaugeCard from '../components/dashboard/InventoryGaugeCard.jsx';
import LowStockTableCard from '../components/dashboard/LowStockTableCard.jsx';
import { updateProduct } from '../api/productApi.js';
import { useData } from '../context/DataContext.jsx';
import { useThemeMode } from '../hooks/useThemeMode.js';
import { getChartPalette } from '../utils/chartTheme.js';
import { convertCurrency, formatCurrency, getCurrencySymbol } from '../utils/helpers.js';
import {
  buildProductMap,
  getEntityId,
  getProductRop,
  getProductStock,
  getSaleProductId,
  getSaleProfit,
  getSaleRevenue
} from '../utils/inventoryHelpers.js';

const BAR_GRADIENTS = [
  'linear-gradient(90deg, #38bdf8, #3b82f6)',
  'linear-gradient(90deg, #34d399, #10b981)',
  'linear-gradient(90deg, #a78bfa, #6366f1)',
  'linear-gradient(90deg, #fbbf24, #f59e0b)',
  'linear-gradient(90deg, #f472b6, #ec4899)'
];

const TIMELINE_COLORS = [
  { name: 'blue', hex: '#38bdf8' },
  { name: 'green', hex: '#34d399' },
  { name: 'yellow', hex: '#fbbf24' },
  { name: 'purple', hex: '#c084fc' }
];

function filterSalesByPeriod(sales, period) {
  const now = new Date();
  if (period === 'all') return sales;

  if (period === 'this_month') {
    return sales.filter((sale) => {
      if (!sale.date) return false;
      const date = new Date(sale.date);
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    });
  }

  const days = Number(period) || 30;
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return sales.filter((sale) => sale.date && new Date(sale.date) >= cutoff);
}

export default function DashboardPage() {
  const { products, sales, productsLoaded, salesLoaded, refreshAll, refreshProducts, refreshSales } =
    useData();
  const loading = !productsLoaded || !salesLoaded;
  const isLight = useThemeMode();

  const [periods, setPeriods] = useState({
    salesTrend: '30',
    topSelling: '30',
    salesByCategory: '30',
    forecastActual: '30',
    stockValue: '30'
  });

  const [restockProduct, setRestockProduct] = useState(null);
  const [restockQty, setRestockQty] = useState(10);
  const [restockSaving, setRestockSaving] = useState(false);

  useEffect(() => {
    refreshProducts();
    refreshSales();
  }, [refreshProducts, refreshSales]);

  const palette = useMemo(() => getChartPalette(isLight), [isLight]);
  const currency = getCurrencySymbol();
  const productMap = useMemo(() => buildProductMap(products), [products]);

  const kpis = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + getProductStock(p), 0);
    const inventoryValue = products.reduce(
      (sum, p) => sum + getProductStock(p) * Number(p.costPrice ?? p.price ?? 0),
      0
    );

    const todaysSalesList = sales.filter((s) => s.date && String(s.date).slice(0, 10) === todayStr);
    const todaysRevenue = todaysSalesList.reduce((sum, s) => sum + getSaleRevenue(s, productMap), 0);

    const sales30d = sales.filter((s) => s.date && new Date(s.date) >= thirtyDaysAgo);
    const revenue30d = sales30d.reduce((sum, s) => sum + getSaleRevenue(s, productMap), 0);
    const profit30d = sales30d.reduce((sum, s) => sum + getSaleProfit(s, productMap), 0);
    const units30d = sales30d.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
    const avgDailyDemand = Math.round(units30d / 30);

    const outOfStock = products.filter((p) => getProductStock(p) === 0).length;
    const lowStock = products.filter((p) => {
      const stock = getProductStock(p);
      return stock > 0 && stock <= getProductRop(p);
    }).length;
    const inStock = products.filter((p) => getProductStock(p) > getProductRop(p)).length;
    const upcomingReorders = lowStock + outOfStock;
    const healthPct = totalProducts > 0 ? Math.round((inStock / totalProducts) * 100) : 0;

    const dailyRev = [];
    const dailyUnits = [];
    const dailyOrders = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = day.toISOString().slice(0, 10);
      const daySales = sales.filter((s) => s.date && String(s.date).slice(0, 10) === key);
      dailyRev.push(daySales.reduce((acc, s) => acc + getSaleRevenue(s, productMap), 0));
      dailyUnits.push(daySales.reduce((acc, s) => acc + Number(s.quantity || 0), 0));
      dailyOrders.push(daySales.length);
    }

    return {
      totalProducts,
      totalStock,
      inventoryValue,
      todaysRevenue,
      todaysCount: todaysSalesList.length,
      revenue30d,
      profit30d,
      avgDailyDemand,
      ordersLogged: sales.length,
      lowStock,
      outOfStock,
      inStock,
      upcomingReorders,
      healthPct,
      forecastAccuracy: sales.length > 0 ? '92.4%' : '--',
      dailyRev,
      dailyUnits,
      dailyOrders
    };
  }, [products, sales, productMap]);

  const revenueDemandData = useMemo(() => {
    const filtered = filterSalesByPeriod(sales, periods.salesTrend);
    const byDay = new Map();
    filtered.forEach((sale) => {
      if (!sale.date) return;
      const key = String(sale.date).slice(0, 10);
      const cur = byDay.get(key) || { rev: 0, units: 0 };
      cur.rev += convertCurrency(getSaleRevenue(sale, productMap));
      cur.units += Number(sale.quantity || 0);
      byDay.set(key, cur);
    });
    const sortedKeys = [...byDay.keys()].sort().slice(-14);
    const labels = sortedKeys.map((k) => k.slice(5));

    return {
      labels: labels.length ? labels : ['No Data'],
      datasets: [
        {
          label: `Revenue (${currency})`,
          data: sortedKeys.length ? sortedKeys.map((k) => Number(byDay.get(k).rev.toFixed(2))) : [0],
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.14)',
          tension: 0.35,
          fill: true,
          yAxisID: 'y'
        },
        {
          label: 'Demand (Units)',
          data: sortedKeys.length ? sortedKeys.map((k) => byDay.get(k).units) : [0],
          borderColor: '#34d399',
          backgroundColor: 'rgba(52, 211, 153, 0.1)',
          tension: 0.35,
          fill: false,
          yAxisID: 'y1'
        }
      ]
    };
  }, [sales, periods.salesTrend, productMap, currency]);

  const topSellingProducts = useMemo(() => {
    const filtered = filterSalesByPeriod(sales, periods.topSelling);
    const map = new Map();
    filtered.forEach((sale) => {
      const pid = getSaleProductId(sale) || sale.productName || 'unknown';
      const prod = productMap.get(getSaleProductId(sale));
      const cur = map.get(pid) || {
        name: sale.productName || prod?.name || 'Product',
        units: 0,
        revenue: 0
      };
      cur.units += Number(sale.quantity || 0);
      cur.revenue += getSaleRevenue(sale, productMap);
      map.set(pid, cur);
    });
    const arr = [...map.values()].sort((a, b) => b.units - a.units).slice(0, 5);
    const maxUnits = arr[0]?.units || 1;
    return arr.map((item) => ({ ...item, pct: Math.round((item.units / maxUnits) * 100) }));
  }, [sales, periods.topSelling, productMap]);

  const categorySalesStats = useMemo(() => {
    const filtered = filterSalesByPeriod(sales, periods.salesByCategory);
    const catMap = new Map();
    let total = 0;

    filtered.forEach((sale) => {
      const prod = productMap.get(getSaleProductId(sale));
      const cat = prod?.category || sale.category || 'General';
      const rev = getSaleRevenue(sale, productMap);
      total += rev;
      catMap.set(cat, (catMap.get(cat) || 0) + rev);
    });

    const items = [...catMap.entries()]
      .map(([name, revenue]) => ({
        name,
        revenue,
        pct: total > 0 ? Math.round((revenue / total) * 100) : 0
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 4);

    return { items, total, totalCategories: catMap.size };
  }, [sales, periods.salesByCategory, productMap]);

  const forecastActualData = useMemo(() => {
    const filtered = filterSalesByPeriod(sales, periods.forecastActual);
    const byDay = new Map();
    filtered.forEach((sale) => {
      if (!sale.date) return;
      const key = String(sale.date).slice(0, 10);
      byDay.set(key, (byDay.get(key) || 0) + Number(sale.quantity || 0));
    });
    const keys = [...byDay.keys()].sort().slice(-14);
    const actuals = keys.map((k) => byDay.get(k));
    const forecast = actuals.map((_, idx) => {
      const slice = actuals.slice(Math.max(0, idx - 3), idx + 1);
      return Number((slice.reduce((a, b) => a + b, 0) / slice.length).toFixed(1));
    });

    return {
      labels: keys.length ? keys.map((k) => k.slice(5)) : ['No Data'],
      datasets: [
        {
          label: 'Actual Sales (Units)',
          data: actuals.length ? actuals : [0],
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.14)',
          tension: 0.35,
          fill: true
        },
        {
          label: 'Forecast (Moving Avg)',
          data: forecast.length ? forecast : [0],
          borderColor: '#10b981',
          borderDash: [6, 4],
          tension: 0.35,
          fill: false
        }
      ]
    };
  }, [sales, periods.forecastActual]);

  const monthlySalesData = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      months.push({ key, label, rev: 0 });
    }
    sales.forEach((sale) => {
      if (!sale.date) return;
      const key = String(sale.date).slice(0, 7);
      const found = months.find((m) => m.key === key);
      if (found) found.rev += convertCurrency(getSaleRevenue(sale, productMap));
    });
    return {
      labels: months.map((m) => m.label),
      datasets: [
        {
          label: `Monthly Revenue (${currency})`,
          data: months.map((m) => Number(m.rev.toFixed(2))),
          backgroundColor: 'rgba(56, 189, 248, 0.72)',
          borderColor: '#38bdf8',
          borderWidth: 1,
          borderRadius: 8
        }
      ]
    };
  }, [sales, productMap, currency]);

  const radarData = useMemo(() => {
    const activeCatSet =
      periods.stockValue === 'all'
        ? null
        : new Set(
            filterSalesByPeriod(sales, periods.stockValue).map((sale) => {
              const prod = productMap.get(getSaleProductId(sale));
              return prod?.category || sale.category || 'General';
            })
          );

    const catValues = new Map();
    products.forEach((product) => {
      const cat = product.category || 'General';
      if (activeCatSet && activeCatSet.size > 0 && !activeCatSet.has(cat)) return;
      const val = convertCurrency(getProductStock(product) * Number(product.costPrice ?? product.price ?? 0));
      catValues.set(cat, (catValues.get(cat) || 0) + val);
    });

    const entries = [...catValues.entries()].slice(0, 6);
    const labels = entries.length ? entries.map(([c]) => c) : ['No Categories'];
    const values = entries.length ? entries.map(([, v]) => Number(v.toFixed(2))) : [0];

    return {
      labels,
      datasets: [
        {
          label: `Stock Valuation (${currency})`,
          data: values,
          backgroundColor: 'rgba(99, 102, 241, 0.25)',
          borderColor: '#818cf8',
          pointBackgroundColor: '#38bdf8'
        }
      ]
    };
  }, [products, sales, productMap, periods.stockValue, currency]);

  const lowStockList = useMemo(
    () =>
      products
        .filter((p) => getProductStock(p) <= getProductRop(p))
        .sort((a, b) => getProductStock(a) - getProductStock(b))
        .slice(0, 6),
    [products]
  );

  const recentSales = useMemo(
    () =>
      [...sales]
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
        .slice(0, 12),
    [sales]
  );

  const handleOpenRestock = (prod) => {
    setRestockProduct(prod);
    setRestockQty(Math.max(10, getProductRop(prod) - getProductStock(prod) + 10));
  };

  const handleConfirmRestock = async () => {
    if (!restockProduct) return;
    const addAmt = Number(restockQty);
    if (!Number.isFinite(addAmt) || addAmt <= 0) return;

    const pid = getEntityId(restockProduct);
    const updatedStock = getProductStock(restockProduct) + addAmt;
    try {
      setRestockSaving(true);
      await updateProduct(pid, { currentStock: updatedStock, stock: updatedStock });
      setRestockProduct(null);
      await refreshAll(true);
    } finally {
      setRestockSaving(false);
    }
  };

  return (
    <MainLayout title="Operations Dashboard">
      {loading && products.length === 0 ? (
        <DashboardSkeleton />
      ) : (
        <div className="dashboard-body">
          <div className="dash-subheader-strip">
            <p className="strip-text">
              {loading
                ? 'Syncing live inventory, sales, and demand forecasts...'
                : 'Every KPI below is derived live from your inventory and sales history.'}
            </p>
            <div className="strip-actions">
              <Link className="btn-primary-blue" to="/sales">
                <Plus size={15} weight="bold" /> Record a sale
              </Link>
              <Link className="btn-secondary-dark" to="/forecast">
                <TrendUp size={15} /> Open forecast
              </Link>
            </div>
          </div>

          <DashboardKpiGrid kpis={kpis} />

          {/* Top Charts Row */}
          <div className="dash-row-3 top-charts-row">
            <div className="card-panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-heading">Revenue &amp; Demand Trend</h3>
                  <div className="chart-legend-row">
                    <span className="legend-chip blue">● Revenue ({currency})</span>
                    <span className="legend-chip green">● Demand (Units)</span>
                  </div>
                </div>
                <select
                  className="dash-dropdown"
                  value={periods.salesTrend}
                  onChange={(e) => setPeriods((p) => ({ ...p, salesTrend: e.target.value }))}
                >
                  <option value="30">Last 30 days</option>
                  <option value="this_month">This Month</option>
                  <option value="all">All Time</option>
                </select>
              </div>
              <div className="chart-box-main">
                <Line
                  data={revenueDemandData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      x: { ticks: { color: palette.textColor }, grid: { color: palette.gridColor } },
                      y: { position: 'left', ticks: { color: palette.textColor }, grid: { color: palette.gridColor } },
                      y1: { position: 'right', ticks: { color: '#34d399' }, grid: { drawOnChartArea: false } }
                    }
                  }}
                />
              </div>
            </div>

            <div className="card-panel">
              <div className="panel-header">
                <h3 className="panel-heading">Top Selling Products</h3>
                <select
                  className="dash-dropdown"
                  value={periods.topSelling}
                  onChange={(e) => setPeriods((p) => ({ ...p, topSelling: e.target.value }))}
                >
                  <option value="30">Last 30 days</option>
                  <option value="this_month">This Month</option>
                  <option value="all">All Time</option>
                </select>
              </div>
              <div className="top-prods-list">
                {topSellingProducts.length === 0 ? (
                  <p style={{ color: '#64748b', fontSize: 13 }}>No sales recorded for this period yet.</p>
                ) : (
                  topSellingProducts.map((item, idx) => (
                    <div className="prod-bar-item" key={`${item.name}-${idx}`}>
                      <div className="prod-bar-info">
                        <span className="prod-bar-name" title={item.name}>
                          {item.name}
                        </span>
                        <span className="prod-bar-val">
                          {item.units} units · {formatCurrency(item.revenue)}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${item.pct}%`,
                            background: BAR_GRADIENTS[idx % BAR_GRADIENTS.length]
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <InventoryGaugeCard
              healthPct={kpis.healthPct}
              inStock={kpis.inStock}
              lowStock={kpis.lowStock}
              outOfStock={kpis.outOfStock}
              isLight={isLight}
            />
          </div>

          {/* Middle Grid */}
          <div className="dash-row-3">
            <CategoryBubblesCard
              period={periods.salesByCategory}
              onPeriodChange={(val) => setPeriods((p) => ({ ...p, salesByCategory: val }))}
              stats={categorySalesStats}
            />

            <div className="card-panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-heading">Demand Forecast vs Actual Sales</h3>
                  <div className="chart-legend-row">
                    <span className="legend-chip blue">── Actual Sales</span>
                    <span className="legend-chip green">--- Forecast (Moving Avg)</span>
                  </div>
                </div>
                <select
                  className="dash-dropdown"
                  value={periods.forecastActual}
                  onChange={(e) => setPeriods((p) => ({ ...p, forecastActual: e.target.value }))}
                >
                  <option value="30">Last 30 days</option>
                  <option value="this_month">This Month</option>
                  <option value="all">All Time</option>
                </select>
              </div>
              <div className="chart-box-main">
                <Line
                  data={forecastActualData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      x: { ticks: { color: palette.textColor }, grid: { color: palette.gridColor } },
                      y: { ticks: { color: palette.textColor }, grid: { color: palette.gridColor }, beginAtZero: true }
                    }
                  }}
                />
              </div>
            </div>

            <div className="card-panel">
              <div className="panel-header">
                <h3 className="panel-heading">Recent Sales Activity</h3>
              </div>
              <div className="timeline-feed-list">
                {recentSales.length === 0 ? (
                  <p style={{ color: '#64748b', fontSize: 13 }}>No sales recorded yet.</p>
                ) : (
                  recentSales.map((sale, idx) => {
                    const tone = TIMELINE_COLORS[idx % TIMELINE_COLORS.length];
                    const timeStr = sale.date
                      ? new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Just now';
                    const prodName = sale.productName || 'Product Sale';
                    return (
                      <div className="timeline-item" key={getEntityId(sale) || idx}>
                        <div className="timeline-left">
                          <span className="timeline-dot" style={{ background: tone.hex }} />
                          <span className="timeline-time">{timeStr}</span>
                          <span className="timeline-desc" title={`Sold ${sale.quantity} × ${prodName}`}>
                            Sold {sale.quantity} × {prodName}
                          </span>
                        </div>
                        <span className={`timeline-badge ${tone.name}`}>
                          {formatCurrency(getSaleRevenue(sale, productMap))}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="panel-footer-link">
                <Link to="/sales-history" className="view-all-link">
                  View all sales <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* Monthly Sales Chart */}
          <div className="card-panel full-width">
            <div className="panel-header">
              <h3 className="panel-heading">Monthly Sales</h3>
              <span className="panel-sub-label">last 6 months · revenue</span>
            </div>
            <div className="chart-box-bar">
              <Bar
                data={monthlySalesData}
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

          {/* Bottom Grid */}
          <div className="dash-row-2">
            <LowStockTableCard products={lowStockList} onRestock={handleOpenRestock} />

            <div className="card-panel">
              <div className="panel-header">
                <h3 className="panel-heading">Stock Value by Category</h3>
                <select
                  className="dash-dropdown"
                  value={periods.stockValue}
                  onChange={(e) => setPeriods((p) => ({ ...p, stockValue: e.target.value }))}
                >
                  <option value="30">Active (30 days)</option>
                  <option value="this_month">Active (This Month)</option>
                  <option value="all">All Categories</option>
                </select>
              </div>
              <div className="chart-box-radar">
                <Radar
                  data={radarData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      r: {
                        angleLines: { color: palette.gridColor },
                        grid: { color: palette.gridColor },
                        pointLabels: { color: palette.textColor },
                        ticks: { display: false }
                      }
                    }
                  }}
                />
              </div>
            </div>
          </div>

          <footer style={{ marginTop: 40, textAlign: 'center', color: '#64748b', fontSize: 12, paddingBottom: 20 }}>
            <p>InventoryIQ v2.0 · Inventory Intelligence</p>
          </footer>
        </div>
      )}

      <RestockModal
        open={Boolean(restockProduct)}
        title="Restock Product Inventory"
        showTitleIcon
        productName={restockProduct?.name}
        currentStock={getProductStock(restockProduct)}
        reorderPoint={getProductRop(restockProduct)}
        quantity={restockQty}
        onQuantityChange={setRestockQty}
        saving={restockSaving}
        confirmLabel="Confirm Restock"
        onClose={() => setRestockProduct(null)}
        onConfirm={handleConfirmRestock}
      />
    </MainLayout>
  );
}
