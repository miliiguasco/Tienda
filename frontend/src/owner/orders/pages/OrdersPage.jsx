import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/PageHeader';
import { LoadingState } from '../../../shared/components/LoadingState';
import { ErrorAlert } from '../../../shared/components/ErrorAlert';
import { Pagination } from '../../../shared/components/Pagination';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { formatPriceDisplay } from '../../../shared/utils/currency';
import { parsePaginatedResponse } from '../../../shared/utils/pagination';
import { ORDER_STATUS_LABELS, ORDER_PAGE_SIZE, fetchOrders } from '../services/orderService';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrders({
        status: statusFilter || undefined,
        page,
      });
      const parsed = parsePaginatedResponse(data, ORDER_PAGE_SIZE);
      setOrders(parsed.results);
      setTotalCount(parsed.totalCount);
      setTotalPages(parsed.totalPages);
      if (page > parsed.totalPages && parsed.totalPages > 0) {
        setPage(parsed.totalPages);
      }
    } catch (e) {
      setError(e?.message || 'No se pudieron cargar los pedidos.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  function handleStatusFilterChange(value) {
    setPage(1);
    setStatusFilter(value);
  }

  return (
    <div>
      <PageHeader title="Pedidos">
        <select
          value={statusFilter}
          onChange={(e) => handleStatusFilterChange(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </PageHeader>

      <ErrorAlert message={error} />

      {loading ? (
        <LoadingState />
      ) : orders.length === 0 ? (
        <div className="owner-card owner-empty">No hay pedidos con ese filtro.</div>
      ) : (
        <div className="owner-card">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.customer_email || o.customer_name}</td>
                  <td>{formatPriceDisplay(o.total)}</td>
                  <td>
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td>{new Date(o.created_at).toLocaleString()}</td>
                  <td>
                    <Link to={`/owner/orders/${o.id}`} className="owner-btn owner-btn--secondary">
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            itemLabel={totalCount === 1 ? 'pedido' : 'pedidos'}
            loading={loading}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
