import { useEffect, useState } from 'react';

export function useThemeMode() {
  const [isLight, setIsLight] = useState(
    () => typeof document !== 'undefined' && document.body.classList.contains('theme-light')
  );

  useEffect(() => {
    const onThemeChange = (e) => {
      if (typeof e.detail?.isLight === 'boolean') {
        setIsLight(e.detail.isLight);
      } else {
        setIsLight(document.body.classList.contains('theme-light'));
      }
    };
    window.addEventListener('themechange', onThemeChange);
    return () => window.removeEventListener('themechange', onThemeChange);
  }, []);

  return isLight;
}
