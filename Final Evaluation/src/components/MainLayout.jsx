import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProducts } from '../api/productApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function MainLayout({ title, children }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reorderItems, setReorderItems] = useState([]);
  const [healthPct, setHealthPct] = useState(null);

  const loadAlertSummary = useCallback(async () => {
    try {
      const products = await getProducts();
      if (!Array.isArray(products)) return;

      const itemsNeedingReorder = products.filter((p) => {
        const stock = Number(p.stock ?? p.currentStock ?? 0);
        const rop = Number(p.reorderPoint ?? 0);
        const min = Number(p.minimumStock ?? 0);
        const threshold = rop > 0 ? rop : min;
        return stock === 0 || (threshold > 0 && stock <= threshold);
      });

      setReorderItems(itemsNeedingReorder);

      if (products.length > 0) {
        const healthy = products.filter((p) => {
          const stock = Number(p.stock ?? p.currentStock ?? 0);
          const min = Number(p.minimumStock ?? 5);
          const rop = Number(p.reorderPoint ?? min);
          return stock > rop;
        }).length;
        setHealthPct(Math.round((healthy / products.length) * 100));
      } else {
        setHealthPct(0);
      }
    } catch {
      // Non-blocking: sidebar and topbar remain functional if backend is sleeping
    }
  }, []);

  useEffect(() => {
    loadAlertSummary();
    const handleInventoryChange = () => loadAlertSummary();
    window.addEventListener('inventory-updated', handleInventoryChange);
    return () => window.removeEventListener('inventory-updated', handleInventoryChange);
  }, [loadAlertSummary]);

  useEffect(() => {
    document.body.classList.toggle('sidebar-open', mobileOpen);
    return () => {
      document.body.classList.remove('sidebar-open');
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (title) {
      document.title = `${title} | InventoryIQ`;
    }
  }, [title]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <Sidebar
        alertCount={reorderItems.length}
        healthPct={healthPct}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="main-wrapper">
        <Topbar
          title={title}
          user={user}
          reorderItems={reorderItems}
          onToggleMobileMenu={() => setMobileOpen((prev) => !prev)}
          onLogout={handleLogout}
        />
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
