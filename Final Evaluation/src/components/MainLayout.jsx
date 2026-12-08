import { useEffect } from 'react';
import { useLayoutTitle } from './AppShell.jsx';

export default function MainLayout({ title, children }) {
  const setTitle = useLayoutTitle();

  useEffect(() => {
    if (title) {
      document.title = `${title} | InventoryIQ`;
      if (setTitle) setTitle(title);
    }
  }, [title, setTitle]);

  return <>{children}</>;
}
