import { createPortal } from 'react-dom';
import { CheckCircle, Printer, Receipt } from '@phosphor-icons/react';
import logoSvg from '../assets/logo.svg';
import { useAuth } from '../context/AuthContext.jsx';
import {
  formatCurrency,
  formatDate,
  getStoreName,
  getSystemSettings,
  getTaxRate
} from '../utils/helpers.js';

export function buildInvoiceNumber(sale) {
  if (sale?.invoiceNumber) return sale.invoiceNumber;
  const rawId = String(sale?.id || sale?._id || '000000');
  const cleanId = rawId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
  const dateStr = sale?.date ? String(sale.date).slice(0, 10).replace(/-/g, '') : '20260819';
  return `INV-${dateStr}-${cleanId}`;
}

export default function InvoiceModal({ sale, product, onClose }) {
  const { user } = useAuth();
  if (!sale) return null;

  const storeName = getStoreName();
  const settings = getSystemSettings();
  const taxRate = getTaxRate();
  const invNum = buildInvoiceNumber(sale);
  const txnId = String(sale.id || sale._id || '000000').slice(-8).toUpperCase();

  const qty = Number(sale.quantity || 1);
  const totalAmount = Number(sale.totalAmount ?? sale.total ?? 0);
  const unitPrice =
    Number(sale.sellingPrice ?? sale.price ?? product?.sellingPrice ?? product?.price ?? 0) ||
    (qty > 0 ? totalAmount / qty : 0);
  const lineTotal = totalAmount > 0 ? totalAmount : qty * unitPrice;

  const subtotal = lineTotal / (1 + taxRate / 100);
  const taxAmount = lineTotal - subtotal;

  return createPortal(
    <div className="invoice-modal-overlay" onClick={onClose}>
      <div className="invoice-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="invoice-modal-header">
          <h3 className="invoice-modal-title">
            <Receipt size={18} /> Official Tax Invoice ({invNum})
          </h3>
          <div className="invoice-modal-actions">
            <button type="button" className="btn-print" onClick={() => window.print()}>
              <Printer size={16} /> Print / Save PDF
            </button>
            <button type="button" className="btn-close-modal" onClick={onClose}>
              &times;
            </button>
          </div>
        </div>

        <div className="invoice-sheet-wrap">
          <div className="invoice-sheet">
            <div className="inv-header-row">
              <div className="inv-brand-box">
                <img src={logoSvg} alt="InventoryIQ Logo" className="inv-logo-img" />
                <div>
                  <h2 className="inv-company-name">{storeName}</h2>
                  <span className="inv-company-tag">OFFICIAL TAX INVOICE</span>
                </div>
              </div>
              <div className="inv-meta-box">
                <h3 className="inv-number-title">{invNum}</h3>
                <p
                  style={{
                    fontFamily: 'monospace',
                    fontSize: 12,
                    color: '#94a3b8',
                    margin: '0 0 4px'
                  }}
                >
                  Txn ID: #{txnId}
                </p>
                <p className="inv-date-text">Issued: {formatDate(sale.date)}</p>
                <span className="status-badge paid">
                  <CheckCircle size={13} weight="bold" /> PAID · COMPLETED
                </span>
              </div>
            </div>

            <div className="inv-details-grid">
              <div className="inv-party-col">
                <h5>BILLED TO</h5>
                <p>{sale.customerName || sale.customer || 'Walk-in Customer'}</p>
                <span>Payment Method: {sale.paymentMethod || 'Cash'}</span>
                <span style={{ color: '#38bdf8' }}>Payment Status: Verified</span>
              </div>
              <div className="inv-party-col">
                <h5>MERCHANT / ISSUED BY</h5>
                <p>{storeName}</p>
                <span>{user?.name || 'Store Admin'}</span>
                <span>{user?.email || settings.businessEmail || 'admin@inventoryflow.com'}</span>
              </div>
            </div>

            <table className="inv-items-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  <th>PRODUCT NAME</th>
                  <th>CATEGORY</th>
                  <th style={{ textAlign: 'center' }}>QTY</th>
                  <th style={{ textAlign: 'right' }}>UNIT PRICE</th>
                  <th style={{ textAlign: 'right' }}>AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1</td>
                  <td>{sale.productName || product?.name || 'Inventory Item'}</td>
                  <td>{product?.category || 'General'}</td>
                  <td style={{ textAlign: 'center' }}>{qty}</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(unitPrice)}</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(lineTotal)}</td>
                </tr>
              </tbody>
            </table>

            <div className="inv-summary-box">
              <div className="inv-sum-row">
                <span>Subtotal (Excl. Tax)</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="inv-sum-row">
                <span>Estimated GST / Tax ({taxRate}%)</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="inv-sum-row total">
                <span>Total Amount</span>
                <span>{formatCurrency(lineTotal)}</span>
              </div>
            </div>

            <div className="inv-footer-note">
              <p>
                Thank you for shopping with {storeName}! For support or inquiries, contact{' '}
                {settings.businessEmail || 'admin@inventoryflow.com'}.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
