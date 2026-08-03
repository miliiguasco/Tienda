import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/PageHeader';
import { LoadingState } from '../../../shared/components/LoadingState';
import { ErrorAlert } from '../../../shared/components/ErrorAlert';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { formatPriceDisplay } from '../../../shared/utils/currency';
import { ORDER_STATUS_LABELS, fetchOrder, updateOrderStatus } from '../services/orderService';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchOrder(id);
        setOrder(data);
      } catch (e) {
        setError(e?.message || 'Pedido no encontrado.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleStatusChange(newStatus) {
    setSaving(true);
    setError('');
    try {
      const updated = await updateOrderStatus(id, newStatus);
      setOrder(updated);
    } catch (e) {
      setError(e?.message || 'No se pudo actualizar el estado.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState />;

  if (!order) return <ErrorAlert message={error || 'Pedido no encontrado.'} />;

  return (
    <div>
      <PageHeader title="Detalle del pedido">
        <Link to="/owner/orders" className="owner-btn owner-btn--secondary">
          Volver
        </Link>
      </PageHeader>

      <ErrorAlert message={error} />

      <div className="owner-card" style={{ marginBottom: 16 }}>
        <p>
          <strong>Cliente:</strong> {order.customer_email}
        </p>
        <p>
          <strong>Total:</strong> {formatPriceDisplay(order.total)}
        </p>
        <p>
          <strong>Fecha:</strong> {new Date(order.created_at).toLocaleString()}
        </p>
        <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong>Estado:</strong> <OrderStatusBadge status={order.status} />
        </p>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
          Cambiar estado:
          <select
            value={order.status}
            disabled={saving}
            onChange={(e) => handleStatusChange(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 8 }}
          >
            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="owner-card">
        <h3 style={{ marginTop: 0 }}>Items</h3>
        <table className="owner-table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Talle</th>
              <th>Cantidad</th>
              <th>Precio</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items?.map((item) => (
              <tr key={item.id}>
                <td>{item.product_name}</td>
                <td>{item.size_label || '—'}</td>
                <td>{item.quantity}</td>
                <td>{formatPriceDisplay(item.price)}</td>
                <td>{formatPriceDisplay(Number(item.price) * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
