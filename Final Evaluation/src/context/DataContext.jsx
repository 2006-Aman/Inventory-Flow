import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getCategories } from '../api/categoryApi.js';
import { getForecastOverview } from '../api/forecastApi.js';
import { getProducts } from '../api/productApi.js';
import { getSales } from '../api/salesApi.js';
import { useAuth } from './AuthContext.jsx';

const DataContext = createContext(null);

const CACHE_TTL = {
  products: 15000,
  sales: 15000,
  categories: 30000,
  forecast: 20000
};

export function DataProvider({ children }) {
  const { isAuthenticated, user } = useAuth();

  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [categories, setCategories] = useState([]);
  const [forecastOverview, setForecastOverview] = useState(null);

  const [productsLoaded, setProductsLoaded] = useState(false);
  const [salesLoaded, setSalesLoaded] = useState(false);
  const [forecastLoaded, setForecastLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const inflightRef = useRef({ products: null, sales: null, categories: null, forecast: null });
  const lastFetchedRef = useRef({ products: 0, sales: 0, categories: 0, forecast: 0 });
  const cacheRef = useRef({ products: [], sales: [], categories: [], forecast: null });
  const loadedRef = useRef({ products: false, sales: false, categories: false, forecast: false });
  const activeUserId = user?.id || user?._id || null;

  const fetchWithCache = useCallback(
    async ({ key, fetcher, setter, setLoaded, force = false }) => {
      if (!isAuthenticated) return cacheRef.current[key];

      const now = Date.now();
      const isFresh =
        !force &&
        loadedRef.current[key] &&
        now - lastFetchedRef.current[key] < CACHE_TTL[key];

      if (isFresh) return cacheRef.current[key];
      if (inflightRef.current[key]) return inflightRef.current[key];

      const request = fetcher()
        .then((result) => {
          cacheRef.current[key] = result;
          loadedRef.current[key] = true;
          lastFetchedRef.current[key] = Date.now();
          setter(result);
          setLoaded?.(true);
          return result;
        })
        .catch(() => {
          loadedRef.current[key] = true;
          setLoaded?.(true);
          return cacheRef.current[key];
        })
        .finally(() => {
          inflightRef.current[key] = null;
        });

      inflightRef.current[key] = request;
      return request;
    },
    [isAuthenticated]
  );

  const refreshProducts = useCallback(
    ({ force = false } = {}) =>
      fetchWithCache({
        key: 'products',
        force,
        fetcher: async () => {
          const list = await getProducts();
          return Array.isArray(list) ? list : [];
        },
        setter: setProducts,
        setLoaded: setProductsLoaded
      }),
    [fetchWithCache]
  );

  const refreshSales = useCallback(
    ({ force = false } = {}) =>
      fetchWithCache({
        key: 'sales',
        force,
        fetcher: async () => {
          const list = await getSales();
          return (Array.isArray(list) ? list : []).sort(
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
          );
        },
        setter: setSales,
        setLoaded: setSalesLoaded
      }),
    [fetchWithCache]
  );

  const refreshCategories = useCallback(
    ({ force = false } = {}) =>
      fetchWithCache({
        key: 'categories',
        force,
        fetcher: async () => {
          const list = await getCategories();
          return Array.isArray(list) ? list : [];
        },
        setter: setCategories
      }),
    [fetchWithCache]
  );

  const refreshForecast = useCallback(
    ({ force = false } = {}) =>
      fetchWithCache({
        key: 'forecast',
        force,
        fetcher: async () => {
          const res = await getForecastOverview({ forecastDays: 7 });
          return res || cacheRef.current.forecast;
        },
        setter: setForecastOverview,
        setLoaded: setForecastLoaded
      }),
    [fetchWithCache]
  );

  const refreshAll = useCallback(
    async (force = true) => {
      if (!isAuthenticated) return;
      setSyncing(true);
      try {
        await Promise.all([
          refreshProducts({ force }),
          refreshSales({ force }),
          refreshCategories({ force }),
          refreshForecast({ force })
        ]);
      } finally {
        setSyncing(false);
      }
    },
    [isAuthenticated, refreshProducts, refreshSales, refreshCategories, refreshForecast]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      cacheRef.current = { products: [], sales: [], categories: [], forecast: null };
      loadedRef.current = { products: false, sales: false, categories: false, forecast: false };
      lastFetchedRef.current = { products: 0, sales: 0, categories: 0, forecast: 0 };
      setProducts([]);
      setSales([]);
      setCategories([]);
      setForecastOverview(null);
      setProductsLoaded(false);
      setSalesLoaded(false);
      setForecastLoaded(false);
      return;
    }

    refreshAll(true);
  }, [isAuthenticated, activeUserId, refreshAll]);

  useEffect(() => {
    const onInventoryUpdated = () => refreshAll(true);
    window.addEventListener('inventory-updated', onInventoryUpdated);
    return () => window.removeEventListener('inventory-updated', onInventoryUpdated);
  }, [refreshAll]);

  return (
    <DataContext.Provider
      value={{
        products,
        sales,
        categories,
        forecastOverview,
        productsLoaded,
        salesLoaded,
        forecastLoaded,
        syncing,
        refreshProducts,
        refreshSales,
        refreshCategories,
        refreshForecast,
        refreshAll
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
