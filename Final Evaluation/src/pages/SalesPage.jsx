import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  ClockCounterClockwise,
  PlusCircle
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { getProducts } from '../api/productApi.js';
import { createSale, getSales } from '../api/salesApi.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import { calculateStockStatus } from '../utils/reorderPoint.js';
import '../styles/sales.css';

function getLocalDateTimeDefault() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export default function SalesPage() {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [saleDate, setSaleDate] = useState(getLocalDateTimeDefault);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [errors, setErrors] = useState({});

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

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id || p._id) === String(selectedProductId)) || null,
    [products, selectedProductId]
  );

  const productMeta = useMemo(() => {
    if (!selectedProduct) return null;
    const stock = Number(selectedProduct.currentStock ?? selectedProduct.stock ?? 0);
    const price = Number(selectedProduct.sellingPrice ?? selectedProduct.price ?? 0);
    const cost = Number(selectedProduct.costPrice ?? 0);
    const unitProfit = price - cost;
    const status = calculateStockStatus(
      stock,
      selectedProduct.minimumStock ?? 5,
      selectedProduct.reorderPoint ?? 0
    );
    const qty = Math.max(0, Number(quantity) || 0);
    return {
      stock,
      price,
      unitProfit,
      status,
      total: price * qty,
      totalProfit: unitProfit * qty
    };
  }, [selectedProduct, quantity]);

  const todayStats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todays = sales.filter((s) => s.date && String(s.date).slice(0, 10) === todayStr);
    let revenue = 0;
    let profit = 0;
    todays.forEach((s) => {
      const qty = Number(s.quantity || 1);
      const total = Number(s.totalAmount ?? s.total ?? qty * Number(s.sellingPrice || 0));
      revenue += total;
      const prod = products.find(
        (p) => String(p.id || p._id) === String(s.productId?._id || s.productId)
      );
      const cost = Number(prod?.costPrice ?? 0);
      const sell = Number(s.sellingPrice ?? prod?.price ?? 0);
      profit += qty * (sell - cost);
    });
    return { orders: todays.length, revenue, profit };
  }, [sales, products]);

  const recentSales = useMemo(
    () => [...sales].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 8),
    [sales]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!selectedProduct) {
      nextErrors.product = 'Please select a product.';
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      nextErrors.quantity = 'Enter a quantity greater than 0.';
    } else if (selectedProduct && qty > Number(selectedProduct.currentStock ?? selectedProduct.stock ?? 0)) {
      nextErrors.quantity = `Insufficient stock. Only ${selectedProduct.currentStock ?? selectedProduct.stock ?? 0} units available.`;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setSubmitting(true);
      setMessage({ text: 'Recording sale & updating inventory...', type: 'loading' });

      const res = await createSale({
        productId: selectedProduct.id || selectedProduct._id,
        quantity: qty,
        sellingPrice: productMeta.price,
        customerName: customerName.trim() || 'Walk-in Customer',
        paymentMethod,
        date: saleDate ? new Date(saleDate).toISOString() : new Date().toISOString()
      });

      const alertMsg = res?.updatedProduct?.alertMessage;
      setMessage({
        text: alertMsg
          ? `Sale saved! ${alertMsg}`
          : `Sale recorded for ${selectedProduct.name} (${qty} units).`,
        type: 'success'
      });

      setQuantity(1);
      setCustomerName('');
      setSaleDate(getLocalDateTimeDefault());
      await loadData();
      window.dispatchEvent(new Event('inventory-updated'));
    } catch (err) {
      setMessage({ text: err.message || 'Failed to record sale.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout title="Record Sale">
      <div className="sales-page">
        <div className="sales-subheader">
          <p className="sales-subtext">
            {loading
              ? 'Loading product catalog and recent sales...'
              : 'Select a product and quantity to log a transaction. Stock levels, analytics, and forecasts update automatically.'}
          </p>
          <Link to="/sales-history" className="btn-history">
            <ClockCounterClockwise size={16} /> Sales History
          </Link>
        </div>

        {message.text && <div className={`sales-message ${message.type}`}>{message.text}</div>}

        <div className="sales-layout">
          <div className="sales-form-panel">
            <h3 className="panel-title">
              <PlusCircle size={20} /> Transaction Details
            </h3>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="sale-product">PRODUCT</label>
                <select
                  id="sale-product"
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    setErrors((prev) => ({ ...prev, product: '' }));
                  }}
                >
                  <option value="">-- Select a product --</option>
                  {products.map((p) => {
                    const pid = p.id || p._id;
                    const stock = Number(p.currentStock ?? p.stock ?? 0);
                    return (
                      <option key={pid} value={pid}>
                        {p.name} (Stock: {stock}){stock <= 0 ? ' - OUT OF STOCK' : ''}
                      </option>
                    );
                  })}
                </select>
                {errors.product && <div className="field-error">{errors.product}</div>}
              </div>

              {selectedProduct && productMeta && (
                <div className="product-info-card">
                  <div className="info-grid">
                    <div>
                      <span>Price</span>
                      <strong>{formatCurrency(productMeta.price)}</strong>
                    </div>
                    <div>
                      <span>Stock</span>
                      <strong>{productMeta.stock}</strong>
                    </div>
                    <div>
                      <span>Unit Profit</span>
                      <strong>{formatCurrency(productMeta.unitProfit)}</strong>
                    </div>
                    <div>
                      <span>Status</span>
                      <strong>{productMeta.status}</strong>
                    </div>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="sale-quantity">QUANTITY</label>
                <input
                  id="sale-quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setErrors((prev) => ({ ...prev, quantity: '' }));
                  }}
                />
                {errors.quantity && <div className="field-error">{errors.quantity}</div>}
              </div>

              <div className="form-group">
                <label htmlFor="sale-customer">CUSTOMER NAME / REF</label>
                <input
                  id="sale-customer"
                  type="text"
                  placeholder="Walk-in Customer"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="sale-payment">PAYMENT METHOD</label>
                <select
                  id="sale-payment"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Online">Online</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sale-date">DATE &amp; TIME</label>
                <input
                  id="sale-date"
                  type="datetime-local"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                />
              </div>

              {selectedProduct && productMeta && (
                <div className="sale-total">
                  <span>TOTAL AMOUNT</span>
                  <strong>{formatCurrency(productMeta.total)}</strong>
                  <small>Estimated Profit: {formatCurrency(productMeta.totalProfit)}</small>
                </div>
              )}

              <button type="submit" className="btn-save-sale" disabled={submitting}>
                <Check size={17} weight="bold" /> {submitting ? 'Saving Sale...' : 'Complete & Save Sale'}
              </button>
            </form>
          </div>

          <div className="sales-summary-panel">
            <h3 className="panel-title">
              <CalendarCheck size={20} /> Today&apos;s Performance
            </h3>

            <div className="today-stats-grid">
              <div className="stat-box">
                <span className="stat-label">ORDERS</span>
                <strong className="stat-val">{todayStats.orders}</strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">REVENUE</span>
                <strong className="stat-val">{formatCurrency(todayStats.revenue)}</strong>
              </div>
              <div className="stat-box">
                <span className="stat-label">PROFIT</span>
                <strong className="stat-val">{formatCurrency(todayStats.profit)}</strong>
              </div>
            </div>

            <h3 className="panel-title activity-title">
              <Clock size={18} /> Recent Activity
            </h3>

            <div className="recent-sales-feed">
              {recentSales.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: 13 }}>No sales logged yet.</p>
              ) : (
                recentSales.map((s) => (
                  <div className="recent-sale-item" key={s.id || s._id}>
                    <div className="recent-sale-left">
                      <span className="recent-sale-title">{s.productName || 'Product'}</span>
                      <span className="recent-sale-sub">
                        {s.quantity} units · {s.customerName || s.customer || 'Walk-in Customer'} ·{' '}
                        {formatDate(s.date)}
                      </span>
                    </div>
                    <span className="recent-sale-price">
                      {formatCurrency(s.totalAmount ?? s.total ?? 0)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <Link to="/sales-history" className="ledger-link">
              View full sales ledger <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
