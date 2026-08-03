import { getPlatformAccessToken } from '../utils/platformStorage';
import { formatApiErrorPayload } from '../utils/apiErrors';
import { getApiConnectionHint, joinApiUrl } from './apiBase';

export async function platformApiRequest(path, { method = 'GET', body, headers } = {}) {
  const token = getPlatformAccessToken();
  const finalHeaders = {
    'Content-Type': 'application/json',
    ...(headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let res;
  try {
    res = await fetch(joinApiUrl(path), {
      method,
      headers: finalHeaders,
      body: body == null ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `No se pudo conectar con el backend (${getApiConnectionHint()}). ` +
        'Verificá que Django esté corriendo: cd tienda && python manage.py runserver',
    );
  }

  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null);

  if (!res.ok) {
    const message =
      formatApiErrorPayload(data, res.status) || `Error del servidor (${res.status})`;
    throw new Error(message);
  }

  return data;
}
