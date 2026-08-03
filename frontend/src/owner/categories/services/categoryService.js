import { apiRequest } from '../../../shared/services/apiClient';
import { fetchAllPaginated, parsePaginatedResponse } from '../../../shared/utils/pagination';

const ADMIN_PAGE_SIZE = 12;
const ALL_PAGE_SIZE = 100;

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('page_size', String(params.pageSize));
  const query = qs.toString();
  return query ? `?${query}` : '';
}

export function fetchCategories(params = {}) {
  return apiRequest(`/api/owner/categories/${buildQuery({ pageSize: ADMIN_PAGE_SIZE, ...params })}`);
}

export function fetchAllCategories() {
  return fetchAllPaginated(
    (page) => fetchCategories({ page, pageSize: ALL_PAGE_SIZE }),
    ALL_PAGE_SIZE,
  );
}

export function createCategory(name) {
  return apiRequest('/api/owner/categories/', {
    method: 'POST',
    body: { name },
  });
}

export function deleteCategory(id) {
  return apiRequest(`/api/owner/categories/${id}/`, {
    method: 'DELETE',
  });
}

export { parsePaginatedResponse, ADMIN_PAGE_SIZE };
