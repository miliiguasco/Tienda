const FIELD_LABELS = {
  email: 'Email',
  password: 'Contraseña',
  owner_email: 'Email del dueño',
  owner_password: 'Contraseña del dueño',
  name: 'Nombre de la tienda',
  slug: 'URL (slug)',
  contact_email: 'Email de contacto',
};

const STATUS_FALLBACKS = {
  400: 'Los datos enviados no son válidos. Revisá el formulario.',
  401: 'Sesión expirada o no autorizado. Volvé a iniciar sesión.',
  403: 'No tenés permiso para esta acción.',
  404: 'No se encontró el servidor o la ruta de la API.',
  500: 'Error interno del servidor.',
};

export function formatApiErrorPayload(data, status) {
  if (data == null) {
    return STATUS_FALLBACKS[status] || null;
  }
  if (typeof data === 'string') {
    const text = data.trim();
    if (!text || text.startsWith('<!DOCTYPE') || text.startsWith('<html')) {
      return STATUS_FALLBACKS[status] || null;
    }
    return text;
  }
  if (typeof data !== 'object') {
    return STATUS_FALLBACKS[status] || null;
  }

  if (typeof data.detail === 'string' && data.detail.trim()) {
    return data.detail.trim();
  }
  if (Array.isArray(data.detail)) {
    const text = data.detail.map((x) => String(x)).join(' ').trim();
    if (text) return text;
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message.trim();
  }

  const errors = data.errors && typeof data.errors === 'object' ? data.errors : data;
  const parts = [];
  for (const [key, val] of Object.entries(errors)) {
    if (key === 'detail' || key === 'message' || key === 'errors') continue;
    const msgs = Array.isArray(val) ? val.map((x) => String(x)) : [String(val)];
    const label = FIELD_LABELS[key] || key;
    parts.push(`${label}: ${msgs.join(' ')}`);
  }
  if (parts.length) return parts.join(' · ');

  return STATUS_FALLBACKS[status] || null;
}
