import { apiGet, apiPost, apiPut } from './apiClient.js';

export async function getUsers() {
  const data = await apiGet('/api/users');
  return Array.isArray(data) ? data : [];
}

export async function getUserById(id) {
  return apiGet(`/api/users/${id}`);
}

export async function createUser(payload) {
  return apiPost('/api/users', payload);
}

export async function updateUser(id, payload) {
  return apiPut(`/api/users/${id}`, payload);
}
