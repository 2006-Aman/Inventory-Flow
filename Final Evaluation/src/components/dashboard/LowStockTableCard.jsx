import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { getEntityId, getProductRop, getProductStock } from '../../utils/inventoryHelpers.js';

export default function LowStockTableCard({ products, onRestock }) {
  return (
    <div className="card-panel">
      <div className="panel-header">
        <h3 className="panel-heading">Low Stock Products</h3>
      </div>

      <div className="table-responsive">
        <table className="dark-table">
          <thead>
            <tr>
              <th>PRODUCT</th>
              <th>CATEGORY</th>
              <th className="text-center">CURRENT STOCK</th>
              <th className="text-center">REORDER POINT</th>
              <th className="text-center">UNITS REQUIRED</th>
              <th className="text-right">ACTION</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                  All inventory items are safely stocked!
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const stock = getProductStock(product);
                const rop = getProductRop(product);
                const needed = Math.max(5, rop - stock + 10);
                return (
                  <tr key={getEntityId(product)}>
                    <td>
                      <strong>{product.name}</strong>
                    </td>
                    <td>{product.category || 'General'}</td>
                    <td className="text-center">
                      <span style={{ color: stock === 0 ? '#ef4444' : '#fbbf24', fontWeight: 700 }}>
                        {stock}
                      </span>
                    </td>
                    <td className="text-center">{rop}</td>
                    <td className="text-center">+{needed}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn-table-action"
                        onClick={() => onRestock(product)}
                      >
                        + Restock
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="panel-footer-link">
        <Link
          to="/reorder"
          style={{
            color: '#3b82f6',
            textDecoration: 'none',
            fontSize: 13,
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          View all low stock products <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
