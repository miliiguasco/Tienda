export function getApiBaseUrl() {
  const fromEnv = process.env.REACT_APP_API_BASE_URL;
  if (fromEnv != null && String(fromEnv).trim() !== '') {
    return String(fromEnv).replace(/\/+$/, '');
  }
  // En desarrollo, rutas relativas → proxy de Create React App (package.json)
  if (process.env.NODE_ENV === 'development') {
    return '';
  }
  return 'http://localhost:8000';
}

export function joinApiUrl(path) {
  const base = getApiBaseUrl();
  const normalizedPath = String(path).startsWith('/') ? String(path) : `/${path}`;
  if (!base) return normalizedPath;
  return `${base}${normalizedPath}`;
}

export function getApiConnectionHint() {
  const base = getApiBaseUrl();
  if (base) return base;
  return 'http://localhost:8000 (proxy del frontend)';
}
