import { useEffect, useMemo, useState } from 'react';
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
import Pagination from '../components/Pagination.jsx';
import { TablePageSkeleton } from '../components/SkeletonLoaders.jsx';
import { deleteSale } from '../api/salesApi.js';
import { useData } from '../context/DataContext.jsx';
import { downloadCsv, escapeCsvCell } from '../utils/csvExport.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import {
  buildProductMap,
  getEntityId,
  getProductPrice,
  getSaleProductId,
  getSaleProfit,
  getSaleRevenue
} from '../utils/inventoryHelpers.js';
import '../styles/invoice.css';
import '../styles/salesHistory.css';

const ITEMS_PER_PAGE = 15;

export default function SalesHistoryPage() {
  const { sales, products, salesLoaded, refreshAll, refreshProducts, refreshSales } = useData();
  const loading = !salesLoaded;

  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);
  const [deleteSaleTarget, setDeleteSaleTarget] = useState(null);
  const [deleteStatus, setDeleteStatus] = useState('idle');
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    refreshProducts();
    refreshSales();
  }, [refreshProducts, refreshSales]);

  const productMap = useMemo(() => buildProductMap(products), [products]);

  const filteredSales = useMemo(() => {
    const q = search.toLowerCase().trim();
    return sales.filter((s) => {
      const pid = getSaleProductId(s);
      const cust = (s.customerName || s.customer || 'Walk-in Customer').toLowerCase();
      const prodName = (s.productName || '').toLowerCase();
      const sid = getEntityId(s).toLowerCase();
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
    const pid = getSaleProductId(s);
    const prod = productMap.get(pid);
    const qty = Number(s.quantity || 1);
    const price = Number(s.sellingPrice ?? s.price ?? getProductPrice(prod));
    const total = getSaleRevenue(s, productMap);
    const profit = getSaleProfit(s, productMap);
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
    const sid = getEntityId(deleteSaleTarget);
    try {
      setDeleteStatus('loading');
      setDeleteError('');
      await deleteSale(sid);
      await refreshAll(true);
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
        escapeCsvCell(formatDate(s.date)),
        escapeCsvCell(s.productName || ''),
        escapeCsvCell(s.customerName || s.customer || 'Walk-in Customer'),
        qty,
        price.toFixed(2),
        profit.toFixed(2),
        total.toFixed(2)
      ];
    });
    downloadCsv(`sales_history_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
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
              {products.map((p) => {
                const pid = getEntityId(p);
                return (
                  <option key={pid} value={pid}>
                    {p.name}
                  </option>
                );
              })}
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

        {loading && sales.length === 0 ? (
          <TablePageSkeleton kpis={0} rows={7} />
        ) : (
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
                    <tr key={getEntityId(s)}>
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

            <Pagination
              totalItems={filteredSales.length}
              itemLabel="sale(s)"
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      <InvoiceModal
        sale={selectedSale}
        product={selectedSale ? productMap.get(getSaleProductId(selectedSale)) : null}
        onClose={() => setSelectedSale(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteSaleTarget)}
        title="Delete Sale Record"
        itemName={deleteSaleTarget?.productName || 'Sale'}
        itemImage={
          (deleteSaleTarget &&
            (productMap.get(getSaleProductId(deleteSaleTarget))?.imageUrl ||
              deleteSaleTarget.productId?.imageUrl)) ||
          ''
        }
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
