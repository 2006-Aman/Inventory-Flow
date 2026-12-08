import { Doughnut } from 'react-chartjs-2';

export default function InventoryGaugeCard({ healthPct, inStock, lowStock, outOfStock, isLight }) {
  const gaugeColor = healthPct >= 70 ? '#34d399' : healthPct >= 40 ? '#fbbf24' : '#ef4444';
  const gaugeLabel = healthPct >= 70 ? 'Good' : healthPct >= 40 ? 'Moderate' : 'Critical';

  return (
    <div className="card-panel center-content">
      <div className="panel-header">
        <h3 className="panel-heading">Inventory Status</h3>
      </div>

      <div className="speedometer-box">
        <Doughnut
          data={{
            labels: ['Healthy', 'Remaining'],
            datasets: [
              {
                data: [healthPct, Math.max(0, 100 - healthPct)],
                backgroundColor: [gaugeColor, isLight ? '#e2e8f0' : '#1e293b'],
                borderWidth: 0
              }
            ]
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            rotation: -90,
            circumference: 180,
            cutout: '78%',
            plugins: { legend: { display: false }, tooltip: { enabled: false } }
          }}
        />
        <div className="speedometer-overlay">
          <span className="speed-score">{healthPct}%</span>
          <span className="speed-label">Overall Stock Health</span>
          <span className="speed-status-pill green" style={{ color: gaugeColor }}>
            {gaugeLabel}
          </span>
        </div>
      </div>

      <div className="speedometer-scale">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '10px 14px',
          marginTop: 18,
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 8,
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ textAlign: 'center', flex: 1, borderRight: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ fontSize: 10.5, color: '#64748b' }}>In Stock</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#34d399' }}>{inStock}</div>
        </div>
        <div style={{ textAlign: 'center', flex: 1, borderRight: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ fontSize: 10.5, color: '#64748b' }}>Low Stock</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fbbf24' }}>{lowStock}</div>
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 10.5, color: '#64748b' }}>Out of Stock</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#ef4444' }}>{outOfStock}</div>
        </div>
      </div>
    </div>
  );
}
