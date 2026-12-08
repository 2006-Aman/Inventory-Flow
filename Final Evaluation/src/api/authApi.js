import { apiRequest, apiRequestRaw } from './apiClient.js';

export async function loginApi(email, password) {
  return apiRequestRaw('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: (email || '').toLowerCase().trim(),
      password: password || ''
    })
  });
}

export async function registerApi(payload) {
  return apiRequestRaw('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: (payload.email || '').toLowerCase().trim(),
      password: payload.password,
      name: `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: payload.role || 'user'
    })
  });
}

export async function getMeApi() {
  return apiRequestRaw('/api/auth/me');
}

export async function updateUserApi(id, payload) {
  return apiRequest(`/api/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function updatePasswordApi(currentPassword, newPassword) {
  return apiRequestRaw('/api/users/me/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword })
  });
}
