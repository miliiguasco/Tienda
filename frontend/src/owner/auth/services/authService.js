import { apiRequest } from '../../../shared/services/apiClient';

// POST /api/owner/auth/login/
// Body: { email, password }
// Respuesta: { access, refresh }
export async function ownerLogin({ email, password }) {
  return apiRequest('/api/owner/auth/login/', {
    method: 'POST',
    body: { email, password },
  });
}

export function requestOwnerPasswordReset({ email }) {
  return apiRequest('/api/owner/auth/password-reset/', {
    method: 'POST',
    body: { email },
  });
}

export function confirmOwnerPasswordReset({ uid, token, password }) {
  return apiRequest('/api/owner/auth/password-reset/confirm/', {
    method: 'POST',
    body: { uid, token, password },
  });
}

