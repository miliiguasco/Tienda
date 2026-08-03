const PLATFORM_ACCESS_TOKEN_KEY = 'platform_access_token';
const PLATFORM_REFRESH_TOKEN_KEY = 'platform_refresh_token';

export function getPlatformAccessToken() {
  return localStorage.getItem(PLATFORM_ACCESS_TOKEN_KEY);
}

export function setPlatformTokens({ access, refresh }) {
  if (access) localStorage.setItem(PLATFORM_ACCESS_TOKEN_KEY, access);
  if (refresh) localStorage.setItem(PLATFORM_REFRESH_TOKEN_KEY, refresh);
}

export function clearPlatformTokens() {
  localStorage.removeItem(PLATFORM_ACCESS_TOKEN_KEY);
  localStorage.removeItem(PLATFORM_REFRESH_TOKEN_KEY);
}

export function isPlatformAuthenticated() {
  return Boolean(getPlatformAccessToken());
}
