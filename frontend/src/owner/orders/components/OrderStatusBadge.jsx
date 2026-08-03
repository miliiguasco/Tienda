import { ORDER_STATUS_LABELS } from '../services/orderService';

export function OrderStatusBadge({ status }) {
  return <span className={`owner-badge owner-badge--${status}`}>{ORDER_STATUS_LABELS[status] || status}</span>;
}
