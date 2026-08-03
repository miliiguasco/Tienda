import { apiRequest } from '../../../shared/services/apiClient';

export function fetchDashboard() {
  return apiRequest('/api/owner/dashboard/');
}
