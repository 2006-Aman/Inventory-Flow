import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle, DownloadSimple, FileText, MagnifyingGlass, Receipt } from '@phosphor-icons/react';
import InvoiceModal, { buildInvoiceNumber } from '../components/InvoiceModal.jsx';
import MainLayout from '../components/MainLayout.jsx';
import Pagination from '../components/Pagination.jsx';
import { TablePageSkeleton } from '../components/SkeletonLoaders.jsx';
import { useData } from '../context/DataContext.jsx';
import { downloadCsv, escapeCsvCell } from '../utils/csvExport.js';
import { formatCurrency, formatDate } from '../utils/helpers.js';
import {
  buildProductMap,
  getEntityId,
  getSaleProductId,
  getSaleRevenue
} from '../utils/inventoryHelpers.js';
import '../styles/invoice.css';

const ITEMS_PER_PAGE = 8;

export default function InvoicesPage() {
  const [searchParams] = useSearchParams();
  const { sales, products, salesLoaded, refreshProducts, refreshSales } = useData();
  const loading = !salesLoaded;

  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);

  useEffect(() => {
    refreshProducts();
    refreshSales();
  }, [refreshProducts, refreshSales]);

  useEffect(() => {
    const saleIdParam = searchParams.get('saleId');
    if (saleIdParam && sales.length) {
      const matched = sales.find((s) => getEntityId(s) === String(saleIdParam));
      if (matched) setSelectedSale(matched);
    }
  }, [searchParams, sales]);

  const productMap = useMemo(() => buildProductMap(products), [products]);

  const filteredInvoices = useMemo(() => {
    const q = search.toLowerCase().trim();
    return sales.filter((s) => {
      const invNum = buildInvoiceNumber(s).toLowerCase();
      const cust = (s.customerName || s.customer || 'Walk-in Customer').toLowerCase();
      const prod = (s.productName || '').toLowerCase();
      const pid = getSaleProductId(s);

      const matchesSearch = !q || invNum.includes(q) || cust.includes(q) || prod.includes(q);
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

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE));
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredInvoices.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredInvoices, currentPage]);

  const handleExportCsv = () => {
    const headers = ['Invoice #', 'Date', 'Customer', 'Product', 'Quantity', 'Total Amount', 'Status'];
    const rows = filteredInvoices.map((s) => [
      escapeCsvCell(buildInvoiceNumber(s)),
      escapeCsvCell(formatDate(s.date)),
      escapeCsvCell(s.customerName || s.customer || 'Walk-in Customer'),
      escapeCsvCell(s.productName || ''),
      Number(s.quantity || 1),
      getSaleRevenue(s, productMap).toFixed(2),
      'PAID'
    ]);
    downloadCsv(`invoices_${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <MainLayout title="Invoices">
      <div className="invoices-page">
        <div className="invoice-subheader">
          <p className="invoice-subtext">
            {loading
              ? 'Loading itemized invoices...'
              : 'Generate, search, preview, and print official itemized tax invoices for your sales ledger.'}
          </p>
          <button type="button" className="btn-csv" onClick={handleExportCsv}>
            <DownloadSimple size={16} /> Export CSV
          </button>
        </div>

        <div className="invoice-filter-card">
          <div className="search-group">
            <span className="search-icon">
              <MagnifyingGlass size={16} />
            </span>
            <input
              type="text"
              placeholder="Search invoice ID, customer name, or item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-item">
            <label htmlFor="invProductFilter">PRODUCT</label>
            <select
              id="invProductFilter"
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

          <div className="filter-item">
            <label htmlFor="invFromDate">FROM</label>
            <input
              id="invFromDate"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="filter-item">
            <label htmlFor="invToDate">TO</label>
            <input
              id="invToDate"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>

        {loading && sales.length === 0 ? (
          <TablePageSkeleton kpis={0} rows={6} />
        ) : (
          <div className="table-card">
            <table className="sales-table">
              <thead>
                <tr>
                  <th>INVOICE #</th>
                  <th>DATE</th>
                  <th>CUSTOMER</th>
                  <th>PRIMARY PRODUCT</th>
                  <th style={{ textAlign: 'center' }}>QTY</th>
                  <th style={{ textAlign: 'right' }}>TOTAL AMOUNT</th>
                  <th style={{ textAlign: 'center' }}>STATUS</th>
                  <th style={{ textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {paginatedInvoices.map((s) => (
                  <tr key={getEntityId(s)}>
                    <td>
                      <strong>{buildInvoiceNumber(s)}</strong>
                    </td>
                    <td>{formatDate(s.date)}</td>
                    <td>{s.customerName || s.customer || 'Walk-in Customer'}</td>
                    <td>{s.productName || 'Inventory Item'}</td>
                    <td style={{ textAlign: 'center' }}>{s.quantity || 1}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(getSaleRevenue(s, productMap))}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="status-badge paid">
                        <CheckCircle size={12} weight="bold" /> PAID
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn-invoice-action"
                        onClick={() => setSelectedSale(s)}
                      >
                        <FileText size={14} /> Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && paginatedInvoices.length === 0 && (
              <div style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                <Receipt size={44} style={{ marginBottom: 10, opacity: 0.5 }} />
                <h3 style={{ margin: '0 0 6px', color: '#e2e8f0' }}>No invoices found</h3>
                <p style={{ margin: 0 }}>No sales transactions matching your search criteria were found.</p>
              </div>
            )}

            <Pagination
              totalItems={filteredInvoices.length}
              itemLabel="invoice(s)"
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
    </MainLayout>
  );
}
