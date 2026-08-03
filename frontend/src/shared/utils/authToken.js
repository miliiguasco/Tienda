import { isJwtExpired } from './jwt';

export function resolveStoredAccessToken(getToken, clearTokens) {
  const token = getToken();
  if (!token) return null;
  if (isJwtExpired(token)) {
    clearTokens();
    return null;
  }
  return token;
}

export function isTokenAuthError(status, data) {
  if (status !== 401) return false;
  const detail =
    typeof data?.detail === 'string'
      ? data.detail
      : Array.isArray(data?.detail)
        ? data.detail.join(' ')
        : '';
  return /token/i.test(detail);
}
