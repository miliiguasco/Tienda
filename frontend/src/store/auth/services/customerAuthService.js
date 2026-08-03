import { customerApiRequest } from '../../../shared/services/customerApiClient';

export function customerRegister(payload) {
  return customerApiRequest('/api/customer/auth/register/', {
    method: 'POST',
    body: payload,
  });
}

export function customerLogin({ email, password }) {
  return customerApiRequest('/api/customer/auth/login/', {
    method: 'POST',
    body: { email, password },
  });
}

export function fetchCustomerProfile() {
  return customerApiRequest('/api/customer/me/');
}

export function updateCustomerProfile(payload) {
  return customerApiRequest('/api/customer/me/', {
    method: 'PATCH',
    body: payload,
  });
}

export function requestCustomerPasswordReset({ email, store_base_path }) {
  return customerApiRequest('/api/customer/auth/password-reset/', {
    method: 'POST',
    body: { email, store_base_path },
  });
}

export function confirmCustomerPasswordReset({ uid, token, password }) {
  return customerApiRequest('/api/customer/auth/password-reset/confirm/', {
    method: 'POST',
    body: { uid, token, password },
  });
}
