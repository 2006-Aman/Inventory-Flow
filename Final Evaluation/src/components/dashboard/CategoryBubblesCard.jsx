import { Star } from '@phosphor-icons/react';
import { formatCurrency } from '../../utils/helpers.js';

const BUBBLE_GRADIENTS = [
  'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
  'linear-gradient(135deg, #059669 0%, #34d399 100%)',
  'linear-gradient(135deg, #d97706 0%, #fbbf24 100%)',
  'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)',
  'linear-gradient(135deg, #7c3aed 0%, #c084fc 100%)'
];

const BUBBLE_POSITIONS = [
  { top: '26%', left: '34%' },
  { top: '6%', left: '10%' },
  { top: '4%', left: '54%' },
  { top: '48%', left: '66%' },
  { top: '48%', left: '6%' }
];

export default function CategoryBubblesCard({ period, onPeriodChange, stats }) {
  return (
    <div className="card-panel">
      <div className="panel-header">
        <h3 className="panel-heading">Sales by Category</h3>
        <select
          className="dash-dropdown"
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
        >
          <option value="30">Last 30 days</option>
          <option value="this_month">This Month</option>
          <option value="all">All Time</option>
        </select>
      </div>

      <div className="bubble-orbit-container">
        {stats.items.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: 13, margin: 'auto' }}>No category sales yet.</p>
        ) : (
          stats.items.map((cat, idx) => {
            const size = Math.max(66, Math.min(106, cat.pct * 0.9 + 62));
            const pos = BUBBLE_POSITIONS[idx % BUBBLE_POSITIONS.length];
            return (
              <div
                key={cat.name}
                className="bubble-node"
                title={`${cat.name}: ${formatCurrency(cat.revenue)} (${cat.pct}%)`}
                style={{
                  width: size,
                  height: size,
                  background: BUBBLE_GRADIENTS[idx % BUBBLE_GRADIENTS.length],
                  top: pos.top,
                  left: pos.left,
                  padding: 6,
                  boxSizing: 'border-box'
                }}
              >
                <span className="bubble-title">{cat.name}</span>
                <span className="bubble-val">{formatCurrency(cat.revenue)}</span>
                <span className="bubble-pct">{cat.pct}%</span>
              </div>
            );
          })
        )}
      </div>

      <div className="total-sales-bottom-box">
        <div className="bubble-summary-left">
          <span className="lbl">Total Sales</span>
          <span className="val">{formatCurrency(stats.total)}</span>
        </div>
        <div className="bubble-summary-right" style={{ fontSize: 12, color: '#94a3b8' }}>
          <Star size={14} /> <span>{stats.totalCategories}</span> Categories
        </div>
      </div>
    </div>
  );
}
