import { apiDelete, apiGet, apiPost, apiPut } from './apiClient.js';

export async function getProducts(params = {}) {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.category) qs.set('category', params.category);
  if (params.status) qs.set('status', params.status);
  const queryString = qs.toString();
  const data = await apiGet(`/api/products${queryString ? `?${queryString}` : ''}`);
  return Array.isArray(data) ? data : [];
}

export async function getProductById(id) {
  return apiGet(`/api/products/${id}`);
}

export async function createProduct(productOrFormData) {
  return apiPost('/api/products', productOrFormData);
}

export async function updateProduct(id, productOrFormData) {
  return apiPut(`/api/products/${id}`, productOrFormData);
}

export async function deleteProduct(id) {
  return apiDelete(`/api/products/${id}`);
}
