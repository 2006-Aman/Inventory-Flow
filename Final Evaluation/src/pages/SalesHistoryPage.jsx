import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DownloadSimple,
  FileText,
  MagnifyingGlass,
  Plus,
  Receipt,
  Trash
} from '@phosphor-icons/react';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import InvoiceModal from '../components/InvoiceModal.jsx';
import MainLayout from '../components/MainLayout.jsx';
import { getProducts } from '../api/productApi.js';
import { deleteSale, getSales } from '../api/salesApi.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import '../styles/invoice.css';
import '../styles/salesHistory.css';

const ITEMS_PER_PAGE = 15;

export default function SalesHistoryPage() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);
  const [deleteSaleTarget, setDeleteSaleTarget] = useState(null);
  const [deleteStatus, setDeleteStatus] = useState('idle');
  const [deleteError, setDeleteError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [prods, salesList] = await Promise.all([
        getProducts().catch(() => []),
        getSales().catch(() => [])
      ]);
      setProducts(Array.isArray(prods) ? prods : []);
      setSales(
        (Array.isArray(salesList) ? salesList : []).sort(
          (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        )
      );
    } catch (err) {
      setMessage({ text: err.message || 'Unable to load sales history.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const productMap = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(String(p.id || p._id), p));
    return map;
  }, [products]);

  const filteredSales = useMemo(() => {
    const q = search.toLowerCase().trim();
    return sales.filter((s) => {
      const pid = String(s.productId?._id || s.productId || '');
      const cust = (s.customerName || s.customer || 'Walk-in Customer').toLowerCase();
      const prodName = (s.productName || '').toLowerCase();
      const sid = String(s.id || s._id || '').toLowerCase();
      const inv = String(s.invoiceNumber || '').toLowerCase();

      const matchesSearch = !q || prodName.includes(q) || cust.includes(q) || sid.includes(q) || inv.includes(q);
      const matchesProd = !productFilter || pid === String(productFilter);

      let matchesDate = true;
      if (s.date) {
        const sDate = String(s.date).slice(0, 10);
        if (fromDate && sDate < fromDate) matchesDate = false;
        if (toDate && sDate > toDate) matchesDate = false;
      }

      return matchesSearch && matchesProd && matchesDate;
    });
  }, [sales, search, productFilter, fromDate, toDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, productFilter, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / ITEMS_PER_PAGE));
  const paginatedSales = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredSales.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredSales, currentPage]);

  const getSaleNumbers = (s) => {
    const pid = String(s.productId?._id || s.productId || '');
    const prod = productMap.get(pid);
    const qty = Number(s.quantity || 1);
    const price = Number(s.sellingPrice ?? s.price ?? prod?.price ?? 0);
    const total = Number(s.totalAmount ?? s.total ?? qty * price);
    const cost = Number(prod?.costPrice ?? 0);
    const profit = Number.isFinite(Number(s.profit)) ? Number(s.profit) : qty * (price - cost);
    return { prod, qty, price, total, profit };
  };

  const handleDeleteSale = (sale) => {
    setDeleteSaleTarget(sale);
    setDeleteStatus('idle');
    setDeleteError('');
  };

  const closeDeleteSaleModal = () => {
    if (deleteStatus === 'loading') return;
    setDeleteSaleTarget(null);
    setDeleteStatus('idle');
    setDeleteError('');
  };

  const confirmDeleteSale = async () => {
    if (!deleteSaleTarget) return;
    const sid = deleteSaleTarget.id || deleteSaleTarget._id;
    try {
      setDeleteStatus('loading');
      setDeleteError('');
      await deleteSale(sid);
      await loadData();
      window.dispatchEvent(new Event('inventory-updated'));
      setDeleteStatus('success');
      setTimeout(() => {
        setDeleteSaleTarget(null);
        setDeleteStatus('idle');
      }, 900);
    } catch (err) {
      setDeleteStatus('error');
      setDeleteError(err.message || 'Failed to delete sale.');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Date', 'Product', 'Customer', 'Quantity', 'Unit Price', 'Profit', 'Total'];
    const rows = filteredSales.map((s) => {
      const { qty, price, total, profit } = getSaleNumbers(s);
      return [
        formatDate(s.date),
        `"${(s.productName || '').replace(/"/g, '""')}"`,
        `"${(s.customerName || s.customer || 'Walk-in Customer').replace(/"/g, '""')}"`,
        qty,
        price.toFixed(2),
        profit.toFixed(2),
        total.toFixed(2)
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales_history_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout title="Sales History">
      <div className="sales-history-page">
        <div className="ledger-subheader">
          <p className="ledger-subtext">
            Complete ledger of recorded sales. Search, filter by product/date range, inspect invoices, and export to CSV.
          </p>
          <div className="header-actions">
            <Link to="/invoices" className="btn-csv" style={{ textDecoration: 'none' }}>
              <FileText size={16} /> Invoices Hub
            </Link>
            <button type="button" className="btn-csv" onClick={handleExportCsv}>
              <DownloadSimple size={16} /> Export CSV
            </button>
            <Link to="/sales" className="btn-new-sale">
              <Plus size={16} weight="bold" /> New Sale Entry
            </Link>
          </div>
        </div>

        <div className="filter-card">
          <div className="filter-group search-group">
            <span className="search-icon">
              <MagnifyingGlass size={16} />
            </span>
            <input
              type="text"
              placeholder="Search product, customer, or transaction ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="productFilter">PRODUCT</label>
            <select
              id="productFilter"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
            >
              <option value="">All Products</option>
              {products.map((p) => (
                <option key={p.id || p._id} value={p.id || p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="fromDateFilter">FROM</label>
            <input
              id="fromDateFilter"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="toDateFilter">TO</label>
            <input
              id="toDateFilter"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>

        {loading && <div className="ledger-message loading">Loading sales ledger...</div>}
        {message.text && <div className={`ledger-message ${message.type}`}>{message.text}</div>}

        <div className="table-card">
          <table className="sales-table">
            <thead>
              <tr>
                <th>DATE</th>
                <th>PRODUCT</th>
                <th>CUSTOMER</th>
                <th className="text-center">QTY</th>
                <th className="text-right">PRICE</th>
                <th className="text-right">PROFIT</th>
                <th className="text-right">TOTAL</th>
                <th className="text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {paginatedSales.map((s) => {
                const { prod, qty, price, total, profit } = getSaleNumbers(s);
                return (
                  <tr key={s.id || s._id}>
                    <td>
                      <span className="date-cell-main">{formatDate(s.date)}</span>
                      <span className="date-cell-sub">{s.paymentMethod || 'Cash'}</span>
                    </td>
                    <td>
                      <span className="product-cell-main">{s.productName || prod?.name || 'Product'}</span>
                      <span className="product-cell-sub">{s.productSku || prod?.sku || ''}</span>
                    </td>
                    <td>
                      <span className="customer-text">{s.customerName || s.customer || 'Walk-in Customer'}</span>
                    </td>
                    <td className="text-center">
                      <span className="qty-badge">{qty}</span>
                    </td>
                    <td className="text-right">
                      <span className="price-text">{formatCurrency(price)}</span>
                    </td>
                    <td className="text-right">
                      <span className="profit-text">{formatCurrency(profit)}</span>
                    </td>
                    <td className="text-right">
                      <span className="total-text">{formatCurrency(total)}</span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn-invoice-action"
                        onClick={() => setSelectedSale(s)}
                      >
                        <Receipt size={14} /> Invoice
                      </button>
                      <button
                        type="button"
                        className="btn-delete-sale"
                        title="Delete & restore stock"
                        onClick={() => handleDeleteSale(s)}
                      >
                        <Trash size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!loading && paginatedSales.length === 0 && (
            <div className="empty-state">
              <Receipt size={48} className="empty-icon" />
              <h3>No sales transactions found</h3>
              <p>Try adjusting your search criteria or date filters.</p>
            </div>
          )}

          <div className="table-footer">
            <span className="sales-count">{filteredSales.length} sale(s)</span>
            <div className="pagination-controls">
              <button
                type="button"
                className="page-btn"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  className={`page-btn${page === currentPage ? ' active' : ''}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                className="page-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      <InvoiceModal
        sale={selectedSale}
        product={
          selectedSale
            ? productMap.get(String(selectedSale.productId?._id || selectedSale.productId || ''))
            : null
        }
        onClose={() => setSelectedSale(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteSaleTarget)}
        title="Delete Sale Record"
        itemName={deleteSaleTarget?.productName || 'Sale'}
        description={`Deleting this sale will restore ${deleteSaleTarget?.quantity || 0} unit(s) back to product stock.`}
        status={deleteStatus}
        errorMessage={deleteError}
        successMessage="Sale deleted & stock restored!"
        onCancel={closeDeleteSaleModal}
        onConfirm={confirmDeleteSale}
      />
    </MainLayout>
  );
}
