import { apiDelete, apiGet, apiPost, apiPut } from './apiClient.js';

export async function getCategories() {
  const data = await apiGet('/api/categories');
  return Array.isArray(data) ? data : [];
}

export async function getCategoryById(id) {
  return apiGet(`/api/categories/${id}`);
}

export async function createCategory(category) {
  return apiPost('/api/categories', category);
}

export const addCategory = createCategory;

export async function updateCategory(id, category) {
  return apiPut(`/api/categories/${id}`, category);
}

export async function deleteCategory(id) {
  return apiDelete(`/api/categories/${id}`);
}
