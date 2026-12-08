import { apiDelete, apiGet, apiPost, apiPut, apiRequestRaw } from './apiClient.js';

export async function getSales(params = {}) {
  const qs = new URLSearchParams();
  if (params.productId) qs.set('productId', params.productId);
  if (params.startDate) qs.set('startDate', params.startDate);
  if (params.endDate) qs.set('endDate', params.endDate);
  if (params.paymentMethod) qs.set('paymentMethod', params.paymentMethod);
  if (params.search) qs.set('search', params.search);
  if (params.limit) qs.set('limit', String(params.limit));

  const queryString = qs.toString();
  const data = await apiGet(`/api/sales${queryString ? `?${queryString}` : ''}`);
  return Array.isArray(data) ? data : [];
}

export async function getSaleById(id) {
  return apiGet(`/api/sales/${id}`);
}

export async function getSalesStats() {
  const data = await apiRequestRaw('/api/sales/stats');
  return data?.stats || data;
}

export async function createSale(saleData) {
  return apiRequestRaw('/api/sales', {
    method: 'POST',
    body: JSON.stringify(saleData)
  });
}

export async function updateSale(id, saleData) {
  return apiPut(`/api/sales/${id}`, saleData);
}

export async function deleteSale(id) {
  return apiDelete(`/api/sales/${id}`);
}
