import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getCategories } from '../api/categoryApi.js';
import { getForecastOverview } from '../api/forecastApi.js';
import { getProducts } from '../api/productApi.js';
import { getSales } from '../api/salesApi.js';
import { useAuth } from './AuthContext.jsx';

const DataContext = createContext(null);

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
  const activeUserId = user?.id || user?._id || null;

  const refreshProducts = useCallback(async ({ force = false } = {}) => {
    if (!isAuthenticated) return [];
    const now = Date.now();
    if (!force && productsLoaded && now - lastFetchedRef.current.products < 15000) {
      return products;
    }
    if (inflightRef.current.products) return inflightRef.current.products;

    const req = getProducts()
      .then((list) => {
        const safe = Array.isArray(list) ? list : [];
        setProducts(safe);
        setProductsLoaded(true);
        lastFetchedRef.current.products = Date.now();
        return safe;
      })
      .catch(() => {
        setProductsLoaded(true);
        return products;
      })
      .finally(() => {
        inflightRef.current.products = null;
      });

    inflightRef.current.products = req;
    return req;
  }, [isAuthenticated, productsLoaded, products]);

  const refreshSales = useCallback(async ({ force = false } = {}) => {
    if (!isAuthenticated) return [];
    const now = Date.now();
    if (!force && salesLoaded && now - lastFetchedRef.current.sales < 15000) {
      return sales;
    }
    if (inflightRef.current.sales) return inflightRef.current.sales;

    const req = getSales()
      .then((list) => {
        const safe = (Array.isArray(list) ? list : []).sort(
          (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        );
        setSales(safe);
        setSalesLoaded(true);
        lastFetchedRef.current.sales = Date.now();
        return safe;
      })
      .catch(() => {
        setSalesLoaded(true);
        return sales;
      })
      .finally(() => {
        inflightRef.current.sales = null;
      });

    inflightRef.current.sales = req;
    return req;
  }, [isAuthenticated, salesLoaded, sales]);

  const refreshCategories = useCallback(async ({ force = false } = {}) => {
    if (!isAuthenticated) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.categories > 0 && now - lastFetchedRef.current.categories < 30000) {
      return categories;
    }
    if (inflightRef.current.categories) return inflightRef.current.categories;

    const req = getCategories()
      .then((list) => {
        const safe = Array.isArray(list) ? list : [];
        setCategories(safe);
        lastFetchedRef.current.categories = Date.now();
        return safe;
      })
      .catch(() => categories)
      .finally(() => {
        inflightRef.current.categories = null;
      });

    inflightRef.current.categories = req;
    return req;
  }, [isAuthenticated, categories]);

  const refreshForecast = useCallback(async ({ force = false } = {}) => {
    if (!isAuthenticated) return null;
    const now = Date.now();
    if (!force && forecastLoaded && now - lastFetchedRef.current.forecast < 20000) {
      return forecastOverview;
    }
    if (inflightRef.current.forecast) return inflightRef.current.forecast;

    const req = getForecastOverview({ forecastDays: 7 })
      .then((res) => {
        if (res) setForecastOverview(res);
        setForecastLoaded(true);
        lastFetchedRef.current.forecast = Date.now();
        return res;
      })
      .catch(() => {
        setForecastLoaded(true);
        return forecastOverview;
      })
      .finally(() => {
        inflightRef.current.forecast = null;
      });

    inflightRef.current.forecast = req;
    return req;
  }, [isAuthenticated, forecastLoaded, forecastOverview]);

  const refreshAll = useCallback(async (force = true) => {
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
  }, [isAuthenticated, refreshProducts, refreshSales, refreshCategories, refreshForecast]);

  useEffect(() => {
    if (!isAuthenticated) {
      setProducts([]);
      setSales([]);
      setCategories([]);
      setForecastOverview(null);
      setProductsLoaded(false);
      setSalesLoaded(false);
      setForecastLoaded(false);
      lastFetchedRef.current = { products: 0, sales: 0, categories: 0, forecast: 0 };
      return;
    }
    refreshAll(true);
    // Only re-seed cache when authenticated session or user ID changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, activeUserId]);

  useEffect(() => {
    const onInventoryUpdated = () => {
      refreshAll(true);
    };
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
