const PREFIX = 'storefront_cart_';

export function loadCart(storeKey) {
  try {
    const raw = localStorage.getItem(`${PREFIX}${storeKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCart(storeKey, items) {
  localStorage.setItem(`${PREFIX}${storeKey}`, JSON.stringify(items));
}

export function clearCartStorage(storeKey) {
  localStorage.removeItem(`${PREFIX}${storeKey}`);
}
