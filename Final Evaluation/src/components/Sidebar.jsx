import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BellRinging,
  ChartBar,
  ChartLine,
  ClockCounterClockwise,
  FileText,
  Package,
  PlusCircle,
  ShoppingCartSimple,
  Sliders,
  SquaresFour,
  X
} from '@phosphor-icons/react';
import logoSvg from '../assets/logo.svg';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: SquaresFour },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/add-product', label: 'Add Product', icon: PlusCircle },
  { to: '/sales', label: 'Sales', icon: ShoppingCartSimple },
  { to: '/sales-history', label: 'Sales History', icon: ClockCounterClockwise },
  { to: '/reorder', label: 'Reorder Alerts', icon: BellRinging, showBadge: true },
  { to: '/forecast', label: 'Demand Forecast', icon: ChartLine },
  { to: '/analytics', label: 'Analytics', icon: ChartBar },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Sliders }
];

function getCountdownToMidnight() {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diff = Math.max(0, Math.floor((midnight - now) / 1000));
  const h = String(Math.floor(diff / 3600)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const s = String(diff % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function Sidebar({ alertCount = 0, healthPct = null, onCloseMobile }) {
  const [countdown, setCountdown] = useState(getCountdownToMidnight);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getCountdownToMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const numericPct =
    healthPct === null || healthPct === undefined ? 0 : Math.min(100, Math.max(0, healthPct));
  const ringDeg = Math.round((numericPct / 100) * 360);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <Link
          to="/dashboard"
          className="sidebar-logo-link"
          onClick={onCloseMobile}
          style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'inherit', flex: 1, minWidth: 0 }}
        >
          <div className="brand-logo-box" style={{ background: 'transparent', boxShadow: 'none', padding: 0 }}>
            <img src={logoSvg} alt="InventoryIQ Logo" style={{ width: 42, height: 42, display: 'block' }} />
          </div>
          <div className="brand-text-group">
            <span className="brand-name">
              Inventory<span className="brand-highlight">IQ</span>
            </span>
            <span className="brand-tagline">FORECAST • REORDER • GROW</span>
          </div>
        </Link>
        <button
          type="button"
          className="icon-btn mobile-close-btn"
          aria-label="Close menu"
          onClick={onCloseMobile}
        >
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar-menu">
        {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onCloseMobile}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={19} />
            <span>{label}</span>
            {showBadge && alertCount > 0 && (
              <span className="badge-count red" id="sidebarAlertCount">
                {alertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer-card">
        <div className="engine-head">
          <span className="engine-status">
            <span className="status-dot" /> Running
          </span>
          <Link to="/forecast" onClick={onCloseMobile} className="engine-view-btn">
            View
          </Link>
        </div>
        <div className="engine-body">
          <div className="engine-ring" id="engine-ring" style={{ '--pct': `${ringDeg}deg` }}>
            <div className="engine-ring-inner">
              <span id="engine-ring-value">
                {healthPct === null || healthPct === undefined ? '--' : `${healthPct}%`}
              </span>
            </div>
          </div>
          <div className="engine-info">
            <span className="engine-title">Forecast Engine</span>
            <span className="engine-desc">Moving Average • 7d</span>
            <span className="engine-refresh">
              Next refresh in <span id="engine-countdown">{countdown}</span>
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
