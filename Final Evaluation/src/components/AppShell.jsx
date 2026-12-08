import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export const LayoutTitleContext = createContext(null);

export function useLayoutTitle() {
  return useContext(LayoutTitleContext);
}

export default function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { products, productsLoaded, syncing } = useData();

  const [title, setTitle] = useState('Operations Dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navPulse, setNavPulse] = useState(false);

  useEffect(() => {
    setNavPulse(true);
    const t = setTimeout(() => setNavPulse(false), 320);
    return () => clearTimeout(t);
  }, [location.pathname]);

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

  const { reorderItems, healthPct } = useMemo(() => {
    if (!productsLoaded) {
      return { reorderItems: [], healthPct: null };
    }

    const itemsNeedingReorder = products.filter((p) => {
      const stock = Number(p.stock ?? p.currentStock ?? 0);
      const rop = Number(p.reorderPoint ?? 0);
      const min = Number(p.minimumStock ?? 0);
      const threshold = rop > 0 ? rop : min;
      return stock === 0 || (threshold > 0 && stock <= threshold);
    });

    if (products.length > 0) {
      const healthy = products.filter((p) => {
        const stock = Number(p.stock ?? p.currentStock ?? 0);
        const min = Number(p.minimumStock ?? 5);
        const rop = Number(p.reorderPoint ?? min);
        return stock > rop;
      }).length;
      return {
        reorderItems: itemsNeedingReorder,
        healthPct: Math.round((healthy / products.length) * 100)
      };
    }

    return { reorderItems: [], healthPct: 0 };
  }, [products, productsLoaded]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <LayoutTitleContext.Provider value={setTitle}>
      <div className="app-layout">
        {(navPulse || syncing) && <div className="route-progress-bar" />}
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
          <main className="content" key={location.pathname}>
            <Outlet />
          </main>
        </div>
      </div>
    </LayoutTitleContext.Provider>
  );
}
