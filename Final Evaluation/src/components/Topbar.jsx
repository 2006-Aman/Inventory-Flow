import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CaretDown,
  CheckCircle,
  List,
  MagnifyingGlass,
  Moon,
  Question,
  SignOut,
  Sun,
  User,
  Warning,
  XCircle
} from '@phosphor-icons/react';

function getGreetingByHour() {
  const hour = new Date().getHours();
  if (hour < 12) return 'GOOD MORNING';
  if (hour < 18) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

function getInitialTheme() {
  return (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('theme') : null) || 'dark';
}

export function applyTheme(theme) {
  const isLight = theme === 'light';
  if (document.documentElement) {
    document.documentElement.classList.toggle('theme-light', isLight);
    document.documentElement.style.backgroundColor = isLight ? '#f8fafc' : '#0b0f19';
  }
  if (document.body) {
    document.body.classList.toggle('theme-light', isLight);
  }
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem('theme', isLight ? 'light' : 'dark');
  }
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: isLight ? 'light' : 'dark', isLight } }));
}

export default function Topbar({
  title = 'Operations Dashboard',
  user = null,
  reorderItems = [],
  onToggleMobileMenu,
  onLogout
}) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState(getInitialTheme);
  const [notiOpen, setNotiOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const bellWrapRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const syncFromStorage = () => setTheme(getInitialTheme());
    const handleThemeChange = (e) => {
      if (e.detail?.theme) setTheme(e.detail.theme);
    };
    window.addEventListener('themechange', handleThemeChange);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener('themechange', handleThemeChange);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (bellWrapRef.current && !bellWrapRef.current.contains(e.target)) {
        setNotiOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const firstName = user?.firstName || user?.name?.split(' ')[0] || 'Aman';
  const fullName = `${user?.firstName || firstName} ${user?.lastName || ''}`.trim() || user?.name || 'Aman Sharma';
  const email = user?.email || 'demo@inventoryflow.com';
  const initial = (firstName[0] || 'A').toUpperCase();
  const avatarImage = user?.avatarImage;

  const formattedDate = now.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  const formattedTime = now.toLocaleTimeString('en-GB', { hour12: false });

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/inventory?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleSignOut = () => {
    setUserMenuOpen(false);
    if (onLogout) {
      onLogout();
    } else {
      sessionStorage.removeItem('inventory_current_user');
      sessionStorage.removeItem('inventoryiq_token');
      navigate('/login');
    }
  };

  const alertCount = reorderItems.length;

  return (
    <header className="navbar">
      <div className="navbar-left" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="icon-btn menu-btn"
          id="menu-toggle"
          title="Toggle menu"
          aria-label="Toggle menu"
          onClick={onToggleMobileMenu}
        >
          <List size={20} />
        </button>
        <div>
          <span className="greeting-subtitle">
            {getGreetingByHour()} • {firstName.toUpperCase()}
          </span>
          <h1 className="navbar-page-title">{title}</h1>
        </div>
      </div>

      <div className="navbar-center">
        <div className="search-bar">
          <MagnifyingGlass size={17} />
          <input
            type="text"
            id="global-search"
            placeholder="Search or jump to..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
        </div>
      </div>

      <div className="navbar-right">
        <div className="date-badge" title="Today's date">
          <Calendar size={16} />
          <span id="liveDate">{formattedDate}</span>
        </div>
        <div className="time-badge" id="liveTime">
          {formattedTime}
        </div>

        <button
          type="button"
          className="icon-btn theme-toggle"
          id="theme-toggle"
          title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
          aria-label="Toggle Theme"
          onClick={toggleTheme}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div ref={bellWrapRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-btn has-badge"
            id="bellBtn"
            title="Notifications"
            aria-label="Notifications"
            onClick={() => {
              setNotiOpen((prev) => !prev);
              setUserMenuOpen(false);
            }}
          >
            <Bell size={18} />
            {alertCount > 0 && <span className="dot-badge">{alertCount}</span>}
          </button>

          <div className={`notification-dropdown${notiOpen ? ' show' : ''}`}>
            <div className="noti-header">
              <strong>Reorder Notifications</strong>
              <span className="noti-count-badge">
                {alertCount} Alert{alertCount !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="noti-body">
              {alertCount === 0 ? (
                <div className="noti-empty">
                  <CheckCircle size={24} style={{ color: '#34d399', marginBottom: 6 }} />
                  <p>All stock levels are healthy!</p>
                </div>
              ) : (
                reorderItems.map((item) => {
                  const stock = Number(item.currentStock ?? item.stock ?? 0);
                  const rop = Number(item.reorderPoint ?? item.minimumStock ?? 0);
                  const isOut = stock === 0;
                  return (
                    <Link
                      key={item.id || item._id || item.sku}
                      to="/reorder"
                      className="noti-item"
                      onClick={() => setNotiOpen(false)}
                    >
                      <div className={`noti-icon ${isOut ? 'out' : 'low'}`}>
                        {isOut ? <XCircle size={17} /> : <Warning size={17} />}
                      </div>
                      <div className="noti-details">
                        <strong>{item.productName || item.name || 'Product'}</strong>
                        <span>
                          {isOut ? 'Out of Stock (0 units)' : `Low Stock: ${stock} units left`} · ROP: {rop}
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
            <div className="noti-footer">
              <Link to="/reorder" onClick={() => setNotiOpen(false)}>
                View Reorder Hub →
              </Link>
            </div>
          </div>
        </div>

        <div
          ref={userMenuRef}
          className="user-profile"
          id="userProfileBtn"
          onClick={() => {
            setUserMenuOpen((prev) => !prev);
            setNotiOpen(false);
          }}
        >
          <div
            className="avatar-circle"
            style={avatarImage ? { backgroundColor: 'transparent', overflow: 'hidden' } : undefined}
          >
            {avatarImage ? (
              <img
                src={avatarImage}
                alt={fullName}
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
              />
            ) : (
              initial
            )}
          </div>
          <span className="user-name">{firstName}</span>
          <CaretDown size={14} />

          <div
            className={`user-dropdown-menu${userMenuOpen ? ' active' : ''}`}
            id="userDropdownMenu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="user-dropdown-header">
              <div
                className="avatar-circle"
                style={{
                  width: 32,
                  height: 32,
                  fontSize: 13,
                  backgroundColor: avatarImage ? 'transparent' : undefined,
                  overflow: 'hidden'
                }}
              >
                {avatarImage ? (
                  <img
                    src={avatarImage}
                    alt={fullName}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
                  />
                ) : (
                  initial
                )}
              </div>
              <div>
                <strong>{fullName}</strong>
                <span>{email}</span>
              </div>
            </div>
            <Link to="/profile" className="user-dropdown-item" onClick={() => setUserMenuOpen(false)}>
              <User size={16} /> Profile
            </Link>
            <Link to="/help" className="user-dropdown-item" onClick={() => setUserMenuOpen(false)}>
              <Question size={16} /> Help &amp; Support
            </Link>
            <button type="button" className="user-dropdown-item signout" id="globalSignOutBtn" onClick={handleSignOut}>
              <SignOut size={16} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
