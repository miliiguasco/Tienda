import { formatPriceDisplay } from './currency';

/**
 * Normaliza un teléfono argentino (u otro) para wa.me (solo dígitos, con código país).
 */
export function normalizeWhatsAppPhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Quitar 0 inicial de marcado local (ej: 011...)
  digits = digits.replace(/^0+/, '');

  // Ya incluye código de país (ej: 54911...)
  if (digits.startsWith('54') && digits.length >= 12) {
    return digits;
  }

  // Celular AR sin 54: 91112345678 o 1112345678
  if (digits.startsWith('9') && digits.length === 11) {
    return `54${digits}`;
  }
  if (digits.length === 10) {
    return `549${digits}`;
  }
  if (digits.startsWith('15') && digits.length === 11) {
    return `549${digits.slice(2)}`;
  }

  return digits;
}

export function buildWhatsAppOrderMessage({
  storeName,
  orderId,
  items,
  subtotal,
  customerName,
  customerEmail,
  customerPhone,
  address,
}) {
  const lines = [
    '🛒 *Nuevo pedido*',
    storeName ? `Tienda: *${storeName}*` : null,
    orderId ? `Nº de pedido: *#${orderId}*` : null,
    '',
    '*Datos del cliente*',
    customerName ? `Nombre: ${customerName}` : null,
    customerEmail ? `Email: ${customerEmail}` : null,
    customerPhone ? `Teléfono: ${customerPhone}` : null,
    address ? `Dirección / envío: ${address}` : null,
    '',
    '*Productos*',
  ].filter((line) => line !== null);

  items.forEach((item, index) => {
    const lineTotal = Number(item.price) * Number(item.quantity);
    lines.push(`${index + 1}. *${item.name}*`);
    if (item.sizeLabel) {
      lines.push(`   Talle: ${item.sizeLabel}`);
    }
    lines.push(
      `   Cantidad: ${item.quantity} × ${formatPriceDisplay(item.price)} = *${formatPriceDisplay(lineTotal)}*`,
    );
    lines.push('');
  });

  lines.push(`*Total: ${formatPriceDisplay(subtotal)}*`);
  lines.push('');
  lines.push('Quiero confirmar este pedido. ¡Gracias!');

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone, message) {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return null;
  const text = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${text}`;
}

/** Abre WhatsApp. Usa la misma pestaña para evitar bloqueo de popups tras llamadas async. */
export function openWhatsAppOrder(phone, message) {
  const url = buildWhatsAppUrl(phone, message);
  if (!url) return false;
  window.location.assign(url);
  return true;
}
