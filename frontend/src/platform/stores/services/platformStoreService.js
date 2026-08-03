import { platformApiRequest } from '../../../shared/services/platformApiClient';

export function platformLogin({ email, password }) {
  return platformApiRequest('/api/platform/auth/login/', {
    method: 'POST',
    body: { email, password },
  });
}

export function createPlatformStore(payload) {
  return platformApiRequest('/api/platform/stores/', {
    method: 'POST',
    body: payload,
  });
}

export function listPlatformStores() {
  return platformApiRequest('/api/platform/stores/');
}
