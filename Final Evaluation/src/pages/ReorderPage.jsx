import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ChartLine,
  CheckCircle,
  Clock,
  DownloadSimple,
  Package,
  Plus,
  Warning,
  XCircle
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { TablePageSkeleton } from '../components/SkeletonLoaders.jsx';
import { updateProduct } from '../api/productApi.js';
import { useData } from '../context/DataContext.jsx';
import { calculateAllProductForecasts } from '../utils/forecastEngine.js';
import '../styles/reorder.css';

export default function ReorderPage() {
  const {
    products,
    sales,
    forecastOverview,
    productsLoaded,
    forecastLoaded,
    refreshAll,
    refreshForecast
  } = useData();
  const loading = !productsLoaded && !forecastLoaded;
  const [message, setMessage] = useState('');

  const [activeProduct, setActiveProduct] = useState(null);
  const [addQty, setAddQty] = useState(10);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    refreshForecast();
  }, [refreshForecast]);

  const forecasts = useMemo(() => {
    if (forecastOverview?.forecasts?.length) {
      return forecastOverview.forecasts;
    }
    return calculateAllProductForecasts(products, sales, 7);
  }, [forecastOverview, products, sales]);

  const counts = useMemo(() => {
    let safe = 0;
    let low = 0;
    let critical = 0;
    let outOfStock = 0;

    forecasts.forEach((r) => {
      const stock = Number(r.currentStock ?? 0);
      const rop = Number(r.reorderPoint ?? 0);
      const safety = Number(r.safetyStock ?? 0);
      const min = Number(r.minimumStock ?? 0);

      if (stock === 0) outOfStock++;
      else if (safety > 0 && stock <= safety) critical++;
      else if (stock <= rop || (min > 0 && stock <= min)) low++;
      else safe++;
    });

    return { safe, low, critical, outOfStock };
  }, [forecasts]);

  const reorderRows = useMemo(() => {
    return forecasts
      .filter((r) => {
        const stock = Number(r.currentStock ?? 0);
        const rop = Number(r.reorderPoint ?? 0);
        const min = Number(r.minimumStock ?? 0);
        return stock === 0 || stock <= rop || (min > 0 && stock <= min) || r.needsReorder;
      })
      .sort((a, b) => Number(a.currentStock ?? 0) - Number(b.currentStock ?? 0));
  }, [forecasts]);

  const handleOpenModal = (item) => {
    const rec = Math.max(10, Number(item.suggestedReorderQuantity || 0) || 15);
    setActiveProduct(item);
    setAddQty(rec);
  };

  const handleSaveRestock = async () => {
    if (!activeProduct) return;
    const qty = Number(addQty);
    if (!Number.isFinite(qty) || qty <= 0) return;

    const targetId = activeProduct.productId || activeProduct.id || activeProduct._id || activeProduct.sku;
    const newStock = Number(activeProduct.currentStock ?? 0) + qty;
    try {
      setSaving(true);
      await updateProduct(targetId, {
        currentStock: newStock,
        stock: newStock
      });
      setActiveProduct(null);
      await refreshAll(true);
    } catch (err) {
      setMessage(err.message || 'Failed to update stock.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Product',
      'SKU',
      'Current Stock',
      'Reorder Point',
      'Avg Daily Demand',
      'Lead Time (Days)',
      'Safety Stock',
      'Recommended Order',
      'Status'
    ];
    const rows = reorderRows.map((r) => {
      const rec =
        Number(r.suggestedReorderQuantity || 0) ||
        Math.max(10, Number(r.reorderPoint || 0) - Number(r.currentStock || 0) + 10);
      return [
        `"${(r.productName || '').replace(/"/g, '""')}"`,
        r.sku || '',
        Number(r.currentStock ?? 0),
        Number(r.reorderPoint ?? 0),
        Number(r.averageDailyDemand ?? 0).toFixed(2),
        Number(r.leadTimeDays ?? r.leadTime ?? 7),
        Number(r.safetyStock ?? 0),
        rec,
        r.status || 'Low Stock'
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reorder_alerts_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout title="Reorder Alerts">
      <div className="reorder-page">
        <div className="reorder-subheader">
          <p className="reorder-subtext">
            {loading
              ? 'Evaluating inventory thresholds and lead-time buffers...'
              : 'Prioritized restock recommendations calculated from live inventory, lead times, and demand velocity.'}
          </p>
          <div className="header-actions">
            <button type="button" className="btn-csv" onClick={handleExportCsv}>
              <DownloadSimple size={16} /> Export CSV
            </button>
            <Link to="/forecast" className="btn-forecast-engine">
              <ChartLine size={16} /> Forecast Engine
            </Link>
          </div>
        </div>

        {loading && forecasts.length === 0 ? (
          <TablePageSkeleton kpis={4} rows={5} />
        ) : (
        <>
        <div className="kpi-grid-4">
          <div className="kpi-card border-green">
            <div className="kpi-head">
              <span className="kpi-title">Safe Stock</span>
              <div className="kpi-icon-box green"><CheckCircle size={18} /></div>
            </div>
            <strong className="kpi-value">{counts.safe}</strong>
            <span className="kpi-sub">products above reorder point</span>
          </div>

          <div className="kpi-card border-yellow">
            <div className="kpi-head">
              <span className="kpi-title">Low Stock</span>
              <div className="kpi-icon-box yellow"><Warning size={18} /></div>
            </div>
            <strong className="kpi-value">{counts.low}</strong>
            <span className="kpi-sub">approaching reorder threshold</span>
          </div>

          <div className="kpi-card border-orange">
            <div className="kpi-head">
              <span className="kpi-title">Critical Level</span>
              <div className="kpi-icon-box orange"><Clock size={18} /></div>
            </div>
            <strong className="kpi-value">{counts.critical}</strong>
            <span className="kpi-sub">at or below safety buffer</span>
          </div>

          <div className="kpi-card border-red">
            <div className="kpi-head">
              <span className="kpi-title">Out of Stock</span>
              <div className="kpi-icon-box red"><XCircle size={18} /></div>
            </div>
            <strong className="kpi-value">{counts.outOfStock}</strong>
            <span className="kpi-sub">zero inventory units remaining</span>
          </div>
        </div>

        {message && (
          <div style={{ marginBottom: 18, padding: '12px 16px', borderRadius: 10, background: 'rgba(239,68,68,0.12)', color: '#f87171' }}>
            {message}
          </div>
        )}

        <div className="table-card">
          <div className="table-card-head">
            <h3 className="card-title"><Package size={18} /> Products Needing Reorder</h3>
            <span className="alert-badge">{reorderRows.length} RESTOCK ALERTS</span>
          </div>

          <div className="table-wrapper">
            <table className="reorder-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th className="text-right">CURRENT STOCK</th>
                  <th className="text-right">REORDER POINT</th>
                  <th className="text-right">AVG DAILY DEMAND</th>
                  <th className="text-right">LEAD TIME</th>
                  <th className="text-right">SAFETY STOCK</th>
                  <th className="text-right">RECOMMENDED ORDER</th>
                  <th className="text-center">STATUS</th>
                  <th className="text-center">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {reorderRows.map((item) => {
                  const stock = Number(item.currentStock ?? 0);
                  const rop = Number(item.reorderPoint ?? 0);
                  const safety = Number(item.safetyStock ?? 0);
                  const recQty =
                    Number(item.suggestedReorderQuantity || 0) ||
                    Math.max(10, rop - stock + 10);
                  const pillClass =
                    stock === 0 ? 'outofstock' : stock <= safety ? 'critical' : 'lowstock';
                  const pillText =
                    stock === 0 ? 'Out of Stock' : stock <= safety ? 'Critical' : 'Reorder Now';

                  return (
                    <tr key={item.productId || item.sku || item.productName}>
                      <td>
                        <span className="prod-name-text">{item.productName}</span>
                        <span className="prod-sku-text">{item.sku || item.category || ''}</span>
                      </td>
                      <td className={`text-right${stock === 0 ? ' stock-zero' : ''}`}>{stock}</td>
                      <td className="text-right">{rop}</td>
                      <td className="text-right">{Number(item.averageDailyDemand ?? 0).toFixed(2)}/d</td>
                      <td className="text-right">{item.leadTimeDays ?? item.leadTime ?? 7}d</td>
                      <td className="text-right">{safety}</td>
                      <td className="text-right rec-order-text">+{recQty} units</td>
                      <td className="text-center">
                        <div className="status-cell-wrapper">
                          <span className={`status-pill ${pillClass}`}>{pillText}</span>
                          {item.daysUntilStockout !== null && item.daysUntilStockout !== undefined && (
                            <span className="status-sub-text">
                              {(() => {
                                const d = Math.max(0, Math.round(Number(item.daysUntilStockout)));
                                return d === 0
                                  ? 'Immediate restock'
                                  : `~${d} ${d === 1 ? 'day' : 'days'} left`;
                              })()}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn-restock"
                          onClick={() => handleOpenModal(item)}
                        >
                          <Plus size={14} weight="bold" /> Restock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!loading && reorderRows.length === 0 && (
            <div className="empty-state">
              <CheckCircle size={48} className="empty-icon" />
              <h3>All products are in safe stock levels!</h3>
              <p>No products currently require inventory restock.</p>
            </div>
          )}
        </div>
        </>
        )}
      </div>

      {activeProduct &&
        createPortal(
          <div className="modal-backdrop active reorder-modal-backdrop" onClick={() => setActiveProduct(null)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <h3>Update Stock Level</h3>
                <button type="button" className="modal-close" onClick={() => setActiveProduct(null)}>
                  &times;
                </button>
              </div>
              <div className="modal-body">
                <p className="stock-info-text">
                  <strong>{activeProduct.productName}</strong> — Current Stock:{' '}
                  {activeProduct.currentStock ?? 0} | Reorder Point: {activeProduct.reorderPoint ?? 0}
                </p>
                <div className="field full-width">
                  <label htmlFor="stockAddQuantity">Units to Restock / Add</label>
                  <input
                    id="stockAddQuantity"
                    type="number"
                    min="1"
                    step="1"
                    value={addQty}
                    onChange={(e) => setAddQty(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setActiveProduct(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-gradient"
                  disabled={saving}
                  onClick={handleSaveRestock}
                >
                  {saving ? 'Updating...' : 'Update Stock'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </MainLayout>
  );
}
