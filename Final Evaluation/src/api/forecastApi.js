import { apiRequestRaw } from './apiClient.js';

export async function getForecastOverview(params = {}) {
  const qs = new URLSearchParams();
  if (params.forecastDays) qs.set('forecastDays', String(params.forecastDays));
  if (params.category && params.category !== 'All') qs.set('category', params.category);

  const queryString = qs.toString();
  return apiRequestRaw(`/api/forecast${queryString ? `?${queryString}` : ''}`);
}

export async function getReorderAlerts() {
  return apiRequestRaw('/api/forecast/alerts');
}

export async function getProductForecast(productId, forecastDays = 7) {
  return apiRequestRaw(`/api/forecast/product/${productId}?forecastDays=${encodeURIComponent(forecastDays)}`);
}

export async function simulateForecast(payload) {
  return apiRequestRaw('/api/forecast/simulate', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}
