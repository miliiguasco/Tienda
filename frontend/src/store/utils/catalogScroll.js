const RETURN_PREFIX = 'catalog-return-';

export function catalogReturnKey(storeKey) {
  return `${RETURN_PREFIX}${storeKey}`;
}

export function peekCatalogReturn(storeKey) {
  if (!storeKey) return null;
  const raw = sessionStorage.getItem(catalogReturnKey(storeKey));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveCatalogReturn(storeKey, partial) {
  if (!storeKey) return;
  const existing = peekCatalogReturn(storeKey) || {};
  sessionStorage.setItem(
    catalogReturnKey(storeKey),
    JSON.stringify({
      ...existing,
      ...partial,
      productId: partial.productId ?? existing.productId,
    }),
  );
}

export function hasPendingCatalogReturn(storeKey) {
  if (!storeKey) return false;
  return sessionStorage.getItem(catalogReturnKey(storeKey)) != null;
}

export function consumeCatalogReturn(storeKey) {
  if (!storeKey) return null;
  const raw = sessionStorage.getItem(catalogReturnKey(storeKey));
  if (raw == null) return null;
  sessionStorage.removeItem(catalogReturnKey(storeKey));
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearCatalogReturn(storeKey) {
  if (!storeKey) return;
  sessionStorage.removeItem(catalogReturnKey(storeKey));
}

export function storeKeyFromPathname(pathname) {
  const slugMatch = pathname.match(/^\/tienda\/([^/]+)/);
  if (slugMatch) return slugMatch[1];
  const idMatch = pathname.match(/^\/store\/([^/]+)/);
  if (idMatch) return `id-${idMatch[1]}`;
  return null;
}

export function scrollToProductsSection() {
  const target = document.getElementById('productos');
  if (!target) return;
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: 'start' });
  });
}

export function scrollToCatalogProduct(productId) {
  if (!productId) return false;
  const target = document.getElementById(`catalog-product-${productId}`);
  if (!target) return false;
  requestAnimationFrame(() => {
    target.scrollIntoView({ block: 'center' });
  });
  return true;
}

/** @deprecated use saveCatalogReturn */
export function saveCatalogScroll(storeKey) {
  saveCatalogReturn(storeKey, { scrollY: window.scrollY });
}

/** @deprecated use hasPendingCatalogReturn */
export function hasPendingCatalogScroll(storeKey) {
  return hasPendingCatalogReturn(storeKey);
}

/** @deprecated */
export function consumeCatalogScroll(storeKey) {
  const ctx = consumeCatalogReturn(storeKey);
  if (!ctx) return null;
  const y = Number(ctx.scrollY);
  return Number.isFinite(y) ? y : null;
}

export function catalogProductId(productId) {
  return `catalog-product-${productId}`;
}
