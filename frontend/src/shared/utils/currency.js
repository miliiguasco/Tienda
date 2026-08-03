/**
 * Formato es-AR: miles con punto → 25000 → "25.000"
 */
export function formatPrice(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0';
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatPriceDisplay(value) {
  return `$${formatPrice(value)}`;
}

/** Convierte "25.000" o "25000" a número para la API */
export function parsePrice(input) {
  if (input == null || input === '') return NaN;
  const str = String(input).trim().replace(/\./g, '').replace(',', '.');
  return Number(str);
}

/** Formatea mientras el usuario escribe (solo dígitos) */
export function formatPriceInput(digitsOnly) {
  if (!digitsOnly) return '';
  const num = Number(digitsOnly);
  if (Number.isNaN(num)) return '';
  return formatPrice(num);
}
