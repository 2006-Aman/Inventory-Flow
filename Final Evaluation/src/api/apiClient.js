export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, '') ||
  'https://inventory-backend-y8nj.onrender.com';

export function getAuthToken() {
  if (typeof sessionStorage !== 'undefined') {
    const token = sessionStorage.getItem('inventoryiq_token');
    if (token) return token;
  }
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem('inventoryiq_token');
  }
  return null;
}

export function resolveAssetUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (/^(https?:|data:|blob:)/i.test(pathOrUrl)) return pathOrUrl;
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${API_BASE_URL}${cleanPath}`;
}

export async function apiRequestRaw(endpoint, options = {}) {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || `API Error: ${response.status} ${response.statusText}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function apiRequest(endpoint, options = {}) {
  const data = await apiRequestRaw(endpoint, options);

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    if (Array.isArray(data.products)) return data.products;
    if (Array.isArray(data.sales)) return data.sales;
    if (Array.isArray(data.categories)) return data.categories;
    if (Array.isArray(data.users)) return data.users;
    if (data.product) return data.product;
    if (data.sale) return data.sale;
    if (data.category) return data.category;
    if (data.user) return data.user;
  }

  return data;
}

export const apiGet = (endpoint) => apiRequest(endpoint);

export const apiPost = (endpoint, data) =>
  apiRequest(endpoint, {
    method: 'POST',
    body: data instanceof FormData ? data : JSON.stringify(data)
  });

export const apiPut = (endpoint, data) =>
  apiRequest(endpoint, {
    method: 'PUT',
    body: data instanceof FormData ? data : JSON.stringify(data)
  });

export const apiDelete = (endpoint) =>
  apiRequest(endpoint, {
    method: 'DELETE'
  });
