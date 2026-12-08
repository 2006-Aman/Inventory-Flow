export function SkeletonBox({ width = '100%', height = 16, radius = 8, style = {} }) {
  return (
    <div
      className="amazon-skeleton"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-body">
      <div className="dash-subheader-strip">
        <SkeletonBox width={360} height={16} />
        <div style={{ display: 'flex', gap: 10 }}>
          <SkeletonBox width={130} height={36} radius={9999} />
          <SkeletonBox width={130} height={36} radius={9999} />
        </div>
      </div>

      <div className="kpi-grid-12">
        {Array.from({ length: 12 }).map((_, i) => (
          <div className="kpi-mini-card" key={i} style={{ gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <SkeletonBox width={36} height={36} radius={10} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <SkeletonBox width="65%" height={11} />
                <SkeletonBox width="80%" height={20} />
              </div>
            </div>
            <SkeletonBox width="100%" height={16} />
          </div>
        ))}
      </div>

      <div className="dash-row-3 top-charts-row">
        {Array.from({ length: 3 }).map((_, i) => (
          <div className="card-panel" key={i} style={{ minHeight: 300, gap: 16 }}>
            <SkeletonBox width="50%" height={18} />
            <SkeletonBox width="100%" height={220} radius={12} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TablePageSkeleton({ kpis = 4, rows = 6 }) {
  return (
    <div className="skeleton-page-wrap">
      {kpis > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${kpis}, minmax(0, 1fr))`,
            gap: 18,
            marginBottom: 22
          }}
        >
          {Array.from({ length: kpis }).map((_, i) => (
            <div className="skeleton-card" key={i}>
              <SkeletonBox width="45%" height={12} />
              <SkeletonBox width="60%" height={28} />
              <SkeletonBox width="75%" height={11} />
            </div>
          ))}
        </div>
      )}

      <div className="skeleton-card" style={{ marginBottom: 20, padding: 16 }}>
        <SkeletonBox width="100%" height={38} radius={10} />
      </div>

      <div className="skeleton-card" style={{ padding: 20, gap: 14 }}>
        <SkeletonBox width="100%" height={20} />
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonBox key={i} width="100%" height={40} radius={10} />
        ))}
      </div>
    </div>
  );
}

export function ChartsPageSkeleton({ kpis = 4 }) {
  return (
    <div className="skeleton-page-wrap">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${kpis}, minmax(0, 1fr))`,
          gap: 18,
          marginBottom: 22
        }}
      >
        {Array.from({ length: kpis }).map((_, i) => (
          <div className="skeleton-card" key={i}>
            <SkeletonBox width="50%" height={12} />
            <SkeletonBox width="65%" height={28} />
            <SkeletonBox width="70%" height={11} />
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 22,
          marginBottom: 22
        }}
      >
        <div className="skeleton-card" style={{ minHeight: 300 }}>
          <SkeletonBox width="45%" height={18} />
          <SkeletonBox width="100%" height={230} radius={12} />
        </div>
        <div className="skeleton-card" style={{ minHeight: 300 }}>
          <SkeletonBox width="45%" height={18} />
          <SkeletonBox width="100%" height={230} radius={12} />
        </div>
      </div>

      <div className="skeleton-card" style={{ gap: 12 }}>
        <SkeletonBox width="35%" height={18} />
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBox key={i} width="100%" height={36} radius={10} />
        ))}
      </div>
    </div>
  );
}
