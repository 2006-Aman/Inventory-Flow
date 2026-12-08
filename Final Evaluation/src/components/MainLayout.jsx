import { useEffect, useState } from 'react';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

function getStoredUser() {
  try {
    const raw = sessionStorage.getItem('inventory_current_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function MainLayout({ title, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser);
  const [reorderItems] = useState([]);

  useEffect(() => {
    document.body.classList.toggle('sidebar-open', mobileOpen);
    return () => {
      document.body.classList.remove('sidebar-open');
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onUserUpdate = () => setUser(getStoredUser());
    window.addEventListener('storage', onUserUpdate);
    return () => window.removeEventListener('storage', onUserUpdate);
  }, []);

  useEffect(() => {
    if (title) {
      document.title = `${title} | InventoryIQ`;
    }
  }, [title]);

  return (
    <div className="app-layout">
      <Sidebar
        alertCount={reorderItems.length}
        healthPct={74}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="main-wrapper">
        <Topbar
          title={title}
          user={user}
          reorderItems={reorderItems}
          onToggleMobileMenu={() => setMobileOpen((prev) => !prev)}
        />
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
