const ACCESS_TOKEN_KEY = 'customer_access_token';
const REFRESH_TOKEN_KEY = 'customer_refresh_token';

export function getCustomerAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setCustomerAccessToken(token) {
  if (!token) {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    return;
  }
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function getCustomerRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setCustomerRefreshToken(token) {
  if (!token) {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    return;
  }
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function clearCustomerTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isCustomerAuthenticated() {
  return Boolean(getCustomerAccessToken());
}
