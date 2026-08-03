import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { LoadingState } from '../../shared/components/LoadingState';
import { formatPriceDisplay } from '../../shared/utils/currency';
import { useStorePaths } from '../hooks/useStorePaths';
import { fetchOrderStatus } from '../services/storefrontService';
import '../styles/storeFront.css';

const STATUS_COPY = {
  paid: {
    title: '¡Pago aprobado!',
    body: 'Tu pago fue confirmado. La tienda preparará tu pedido.',
    tone: 'success',
  },
  awaiting_payment: {
    title: 'Pago pendiente',
    body: 'Estamos esperando la confirmación de Mercado Pago.',
    tone: 'pending',
  },
  pending: {
    title: 'Pedido registrado',
    body: 'Tu pedido quedó registrado y la tienda lo revisará.',
    tone: 'pending',
  },
  cancelled: {
    title: 'Pago no completado',
    body: 'El pago fue cancelado o rechazado. Podés intentar de nuevo desde el carrito.',
    tone: 'error',
  },
};

export default function PaymentResultPage({ variant = 'success' }) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { base } = useStorePaths();
  const orderId = searchParams.get('order_id');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId && slug));

  useEffect(() => {
    if (!orderId || !slug) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    let attempts = 0;

    async function load() {
      try {
        const data = await fetchOrderStatus(orderId, slug);
        if (!cancelled) setOrder(data);
        if (!cancelled && data.status === 'awaiting_payment' && attempts < 5) {
          attempts += 1;
          window.setTimeout(load, 2000);
        }
      } catch {
        if (!cancelled) setOrder(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [orderId, slug]);

  const fallback = {
    success: STATUS_COPY.paid,
    pendiente: STATUS_COPY.awaiting_payment,
    error: STATUS_COPY.cancelled,
  }[variant];

  const copy = STATUS_COPY[order?.status] || fallback;

  if (loading) {
    return (
      <main className="store-front store-front--centered">
        <LoadingState message="Verificando pago…" />
      </main>
    );
  }

  return (
    <main className="store-front store-front--centered">
      <div className={`store-front__payment-result store-front__payment-result--${copy.tone}`}>
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
        {order ? (
          <p>
            Pedido <strong>#{order.order_id}</strong>
            {order.total ? (
              <>
                {' '}
                — Total: <strong>{formatPriceDisplay(order.total)}</strong>
              </>
            ) : null}
          </p>
        ) : orderId ? (
          <p>
            Pedido <strong>#{orderId}</strong>
          </p>
        ) : null}
        <Link to={base} className="store-front__cta" style={{ display: 'inline-block', textDecoration: 'none' }}>
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}
