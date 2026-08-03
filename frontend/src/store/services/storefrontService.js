import { customerApiRequest } from '../../shared/services/customerApiClient';

export function fetchPublicStoreById(storeId) {
  return customerApiRequest(`/api/stores/${storeId}/`, { headers: {} });
}

export function fetchPublicStoreBySlug(slug) {
  return customerApiRequest(`/api/stores/slug/${encodeURIComponent(slug)}/`, { headers: {} });
}

function buildProductsQuery(params = {}) {
  const qs = new URLSearchParams();
  if (params.store) qs.set('store', String(params.store));
  if (params.slug) qs.set('slug', params.slug);
  if (params.category) qs.set('category', params.category);
  if (params.q) qs.set('q', params.q);
  if (params.page) qs.set('page', String(params.page));
  return qs;
}

export function fetchPublicProductsByStoreId(storeId, params = {}) {
  const qs = buildProductsQuery({ ...params, store: storeId });
  return customerApiRequest(`/api/products/?${qs.toString()}`, { headers: {} });
}

export function fetchPublicProductsBySlug(slug, params = {}) {
  const qs = buildProductsQuery({ ...params, slug });
  return customerApiRequest(`/api/products/?${qs.toString()}`, { headers: {} });
}

export function fetchPublicCategoriesBySlug(slug, params = {}) {
  const qs = new URLSearchParams({ slug });
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('page_size', String(params.pageSize));
  return customerApiRequest(`/api/categories/?${qs.toString()}`, { headers: {} });
}

export function fetchPublicCategoriesByStoreId(storeId, params = {}) {
  const qs = new URLSearchParams({ store: String(storeId) });
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('page_size', String(params.pageSize));
  return customerApiRequest(`/api/categories/?${qs.toString()}`, { headers: {} });
}

export function fetchPublicProductBySlug(slug, productId) {
  return customerApiRequest(`/api/products/${productId}/?slug=${encodeURIComponent(slug)}`, { headers: {} });
}

export function fetchPublicProductByStoreId(storeId, productId) {
  return customerApiRequest(`/api/products/${productId}/?store=${encodeURIComponent(storeId)}`, { headers: {} });
}

export function checkoutCart(payload) {
  return customerApiRequest('/api/checkout/', {
    method: 'POST',
    body: payload,
  });
}

export function checkoutMercadoPago(payload) {
  return customerApiRequest('/api/checkout/mercadopago/', {
    method: 'POST',
    body: payload,
  });
}

export function fetchOrderStatus(orderId, slug) {
  return customerApiRequest(
    `/api/orders/${orderId}/status/?slug=${encodeURIComponent(slug)}`,
    { headers: {} },
  );
}

// Public reads work without token; customerApiRequest only adds token if present.

/** @deprecated use fetchPublicStoreById or fetchPublicStoreBySlug */
export function fetchPublicStore(storeId) {
  return fetchPublicStoreById(storeId);
}

/** @deprecated */
export function fetchPublicProducts(storeId) {
  return fetchPublicProductsByStoreId(storeId);
}
