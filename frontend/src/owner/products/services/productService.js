import { apiRequest } from '../../../shared/services/apiClient';

export const PRODUCT_PAGE_SIZE = 12;

function toProductFormData(data) {
  const form = new FormData();
  if (data.name != null) form.append('name', String(data.name));
  if (data.description != null) form.append('description', String(data.description));
  if (data.price != null) form.append('price', String(data.price));
  if (data.size_type != null) form.append('size_type', String(data.size_type));
  if (data.category_id != null && data.category_id !== '') {
    form.append('category_id', String(data.category_id));
  }
  if (Array.isArray(data.sizes)) {
    form.append('sizes', JSON.stringify(data.sizes));
  }

  const files = [];
  if (Array.isArray(data.images)) {
    data.images.forEach((file) => {
      if (file instanceof File) files.push(file);
    });
  }
  if (data.image instanceof File) files.push(data.image);
  files.forEach((file) => form.append('images', file));

  return form;
}

function toProductJsonBody(data) {
  return {
    name: data.name,
    description: data.description ?? '',
    price: data.price,
    size_type: data.size_type,
    sizes: data.sizes,
    category_id: Number(data.category_id),
  };
}

function hasUploadFiles(data) {
  if (data.image instanceof File) return true;
  return Array.isArray(data.images) && data.images.some((f) => f instanceof File);
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('page_size', String(params.pageSize));
  const query = qs.toString();
  return query ? `?${query}` : '';
}

export function fetchProducts(params = {}) {
  return apiRequest(`/api/owner/products/${buildQuery({ pageSize: PRODUCT_PAGE_SIZE, ...params })}`);
}

export function fetchProduct(id) {
  return apiRequest(`/api/owner/products/${id}/`);
}

export function createProduct(data) {
  return apiRequest('/api/owner/products/', {
    method: 'POST',
    body: hasUploadFiles(data) ? toProductFormData(data) : toProductJsonBody(data),
  });
}

export function updateProduct(id, data) {
  return apiRequest(`/api/owner/products/${id}/`, {
    method: 'PATCH',
    body: hasUploadFiles(data) ? toProductFormData(data) : toProductJsonBody(data),
  });
}

export function deleteProductImage(productId, imageId) {
  return apiRequest(`/api/owner/products/${productId}/images/${imageId}/`, {
    method: 'DELETE',
  });
}

export function deleteProduct(id) {
  return apiRequest(`/api/owner/products/${id}/`, { method: 'DELETE' });
}
