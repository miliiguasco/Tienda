import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/PageHeader';
import { LoadingState } from '../../../shared/components/LoadingState';
import { ErrorAlert } from '../../../shared/components/ErrorAlert';
import { fetchDashboard } from '../services/dashboardService';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchDashboard();
        setData(res);
      } catch (e) {
        setError(e?.message || 'No se pudo cargar el dashboard.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingState />;

  const stats = data?.stats ?? {};

  return (
    <div>
      <PageHeader title="Dashboard" />

      <ErrorAlert message={error} />

      <div className="owner-stats">
        <div className="owner-stat">
          <div className="owner-stat__label">Productos</div>
          <div className="owner-stat__value">{stats.products_count ?? 0}</div>
        </div>
        <div className="owner-stat">
          <div className="owner-stat__label">Pedidos</div>
          <div className="owner-stat__value">{stats.orders_count ?? 0}</div>
        </div>
        <div className="owner-stat">
          <div className="owner-stat__label">Pendientes</div>
          <div className="owner-stat__value">{stats.pending_orders ?? 0}</div>
        </div>
        <div className="owner-stat">
          <div className="owner-stat__label">Stock bajo (≤5)</div>
          <div className="owner-stat__value" style={{ color: stats.low_stock_count > 0 ? '#b91c1c' : undefined }}>
            {stats.low_stock_count ?? 0}
          </div>
        </div>
      </div>

      <div className="owner-actions owner-actions--stacked">
        <Link to="/owner/products/new" className="owner-btn owner-btn--primary">
          + Nuevo producto
        </Link>
        <Link to="/owner/products" className="owner-btn owner-btn--secondary">
          Ver productos
        </Link>
        <Link to="/owner/orders" className="owner-btn owner-btn--secondary">
          Ver pedidos
        </Link>
      </div>
    </div>
  );
}
