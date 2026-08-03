import { apiRequest } from '../../../shared/services/apiClient';

export const ORDER_PAGE_SIZE = 12;

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('page_size', String(params.pageSize));
  const query = qs.toString();
  return query ? `?${query}` : '';
}

export function fetchOrders(params = {}) {
  return apiRequest(`/api/owner/orders/${buildQuery({ pageSize: ORDER_PAGE_SIZE, ...params })}`);
}

export function fetchOrder(id) {
  return apiRequest(`/api/owner/orders/${id}/`);
}

export function updateOrderStatus(id, status) {
  return apiRequest(`/api/owner/orders/${id}/`, { method: 'PATCH', body: { status } });
}

export const ORDER_STATUS_LABELS = {
  awaiting_payment: 'Esperando pago',
  pending: 'Pendiente',
  paid: 'Pagado',
  cancelled: 'Cancelado',
  shipped: 'Enviado',
};
