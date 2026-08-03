import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ErrorAlert } from '../../shared/components/ErrorAlert';
import { formatPriceDisplay } from '../../shared/utils/currency';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl, openWhatsAppOrder } from '../../shared/utils/whatsappOrder';
import { useCustomerAuth } from '../auth/CustomerAuthProvider';
import { fetchCustomerProfile } from '../auth/services/customerAuthService';
import { useCart } from '../cart/CartContext';
import { StoreCartLink } from '../components/StoreCartLink';
import { StoreCustomerNav } from '../components/StoreCustomerNav';
import { useStorePaths } from '../hooks/useStorePaths';
import { checkoutCart, checkoutMercadoPago, fetchPublicStoreById, fetchPublicStoreBySlug } from '../services/storefrontService';
import '../styles/storeFront.css';

export default function CartPage() {
  const location = useLocation();
  const { slug, storeId, base } = useStorePaths();
  const { items, itemCount, subtotal, setQuantity, removeItem, clearCart } = useCart();
  const { isAuthenticated, customer, setProfile } = useCustomerAuth();

  const [store, setStore] = useState(null);
  const [loadingStore, setLoadingStore] = useState(true);
  const [checkoutForm, setCheckoutForm] = useState({
    customer_name: '',
    customer_email: '',
    phone: '',
    address: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('whatsapp');

  const customerName = isAuthenticated ? customer?.name || checkoutForm.customer_name : checkoutForm.customer_name;
  const customerEmail = isAuthenticated ? customer?.email || checkoutForm.customer_email : checkoutForm.customer_email;
  const mercadoPagoEnabled = Boolean(store?.mercado_pago_enabled);

  useEffect(() => {
    if (!store) return;
    if (store.mercado_pago_enabled) {
      setPaymentMethod('mercadopago');
    } else if (store.phone?.trim()) {
      setPaymentMethod('whatsapp');
    }
  }, [store]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingStore(true);
      try {
        const data = slug
          ? await fetchPublicStoreBySlug(slug)
          : await fetchPublicStoreById(storeId);
        if (!cancelled) setStore(data);
      } catch {
        if (!cancelled) setStore(null);
      } finally {
        if (!cancelled) setLoadingStore(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug, storeId]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (customer) return;
    fetchCustomerProfile()
      .then((profile) => setProfile(profile))
      .catch(() => {});
  }, [isAuthenticated, customer, setProfile]);

  useEffect(() => {
    if (!customer) return;
    setCheckoutForm({
      customer_name: customer.name || '',
      customer_email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
    });
  }, [customer]);

  async function handleCheckout(e) {
    e.preventDefault();
    if (!items.length) return;

    if (paymentMethod === 'whatsapp') {
      if (!store?.phone?.trim()) {
        setError('Esta tienda no tiene WhatsApp configurado.');
        return;
      }
      if (!checkoutForm.phone.trim()) {
        setError('Ingresá tu teléfono para coordinar el pedido por WhatsApp.');
        return;
      }
    } else if (!mercadoPagoEnabled) {
      setError('Mercado Pago no está disponible en esta tienda.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        slug: slug || undefined,
        store_id: storeId || undefined,
        items: items.map((i) => ({
          product_id: i.productId,
          quantity: i.quantity,
          size_label: i.sizeLabel || '',
        })),
        phone: checkoutForm.phone,
        address: checkoutForm.address,
      };
      if (!isAuthenticated) {
        payload.customer_name = checkoutForm.customer_name;
        payload.customer_email = checkoutForm.customer_email;
      }

      if (paymentMethod === 'mercadopago') {
        const result = await checkoutMercadoPago(payload);
        clearCart();
        if (result.mercado_pago_live_mode === false) {
          window.alert(
            'Este es un pago de prueba. Abrí Mercado Pago en una ventana de incógnito e iniciá sesión con una cuenta comprador de prueba. No uses tu cuenta real de Mercado Pago.',
          );
        }
        window.location.href = result.init_point;
        return;
      }

      const result = await checkoutCart(payload);
      const message = buildWhatsAppOrderMessage({
        storeName: store.name,
        orderId: result.order_id,
        items,
        subtotal,
        customerName: customerName?.trim(),
        customerEmail: customerEmail?.trim(),
        customerPhone: checkoutForm.phone.trim(),
        address: checkoutForm.address.trim(),
      });
      const whatsappUrl = buildWhatsAppUrl(store.phone, message);
      if (!whatsappUrl) {
        setError(
          'El teléfono de la tienda no es válido para WhatsApp. Pedile al dueño que lo revise en la configuración.',
        );
        return;
      }

      clearCart();
      openWhatsAppOrder(store.phone, message);
      // La redirección sale de la página; no hace falta setSuccess.
    } catch (err) {
      setError(err?.message || 'No se pudo completar el pedido.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className="store-front store-front--centered">
        <div className="store-front__cart-success owner-card" style={{ maxWidth: 480, padding: 32 }}>
          <h1 style={{ marginTop: 0 }}>¡Pedido registrado!</h1>
          <p>
            Tu pedido <strong>#{success.order_id}</strong> quedó guardado por un total de{' '}
            <strong>{formatPriceDisplay(success.total)}</strong>.
          </p>
          <p style={{ color: '#64748b' }}>
            Se abrió WhatsApp para que envíes el detalle a la tienda. Si no se abrió, usá el botón de abajo.
          </p>
          {success.whatsappUrl ? (
            <a
              href={success.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="store-front__cta store-front__cta--whatsapp"
              style={{ display: 'inline-block', textDecoration: 'none', marginTop: 8 }}
            >
              Abrir WhatsApp
            </a>
          ) : null}
          <Link
            to={base}
            className="store-front__cta"
            style={{ display: 'inline-block', textDecoration: 'none', marginTop: 16 }}
          >
            Volver a la tienda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="store-front">
      <header className="store-front__header store-front__header--compact">
        <div className="store-front__header-inner">
          <div className="store-front__brand">
            {store?.logo_url ? (
              <img src={store.logo_url} alt="" className="store-front__logo" />
            ) : (
              <div className="store-front__logo store-front__logo--fallback">
                {store?.name?.charAt(0) || 'T'}
              </div>
            )}
            <div>
              <p className="store-front__brand-kicker">{store?.name || 'Tu tienda'}</p>
              <h1>Carrito</h1>
            </div>
          </div>
          <nav className="store-front__header-nav">
            <Link to={base} className="store-front__back-link">
              ← Seguir comprando
            </Link>
            <StoreCustomerNav />
            <StoreCartLink />
          </nav>
        </div>
      </header>

      <section className="store-front__cart">
        <ErrorAlert message={error} />

        {!isAuthenticated ? (
          <p className="store-front__cart-auth-hint">
            <Link to={`${base}/ingresar`} state={{ from: location }}>
              Ingresá
            </Link>{' '}
            o{' '}
            <Link to={`${base}/registro`} state={{ from: location }}>
              creá una cuenta
            </Link>{' '}
            para completar el pedido más rápido.
          </p>
        ) : (
          <p className="store-front__cart-auth-hint">
            Comprando como <strong>{customer?.email}</strong>
          </p>
        )}

        {loadingStore ? (
          <p>Cargando…</p>
        ) : items.length === 0 ? (
          <div className="store-front__empty-products">
            <p>Tu carrito está vacío.</p>
            <Link to={base} className="store-front__cta" style={{ display: 'inline-block', marginTop: 16, textDecoration: 'none' }}>
              Ver productos
            </Link>
          </div>
        ) : (
          <div className="store-front__cart-grid">
            <div className="store-front__cart-items">
              <h2>Productos ({itemCount})</h2>
              <ul className="store-front__cart-list">
                {items.map((item) => (
                  <li key={item.lineKey} className="store-front__cart-item">
                    <div className="store-front__cart-item-image">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt="" />
                      ) : (
                        <span>Sin foto</span>
                      )}
                    </div>
                    <div className="store-front__cart-item-info">
                      <Link to={`${base}/producto/${item.productId}`}>{item.name}</Link>
                      {item.sizeLabel ? <p className="store-front__cart-item-size">Talle: {item.sizeLabel}</p> : null}
                      <p>{formatPriceDisplay(item.price)} c/u</p>
                      <div className="store-front__cart-item-actions">
                        <label>
                          Cant.
                          <input
                            type="number"
                            min={1}
                            max={item.stock}
                            value={item.quantity}
                            onChange={(ev) => setQuantity(item.lineKey, Number(ev.target.value))}
                          />
                        </label>
                        <button type="button" onClick={() => removeItem(item.lineKey)}>
                          Quitar
                        </button>
                      </div>
                    </div>
                    <div className="store-front__cart-item-total">
                      {formatPriceDisplay(item.price * item.quantity)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="store-front__cart-summary">
              <h2>Resumen</h2>
              <p className="store-front__cart-subtotal">
                Subtotal: <strong>{formatPriceDisplay(subtotal)}</strong>
              </p>
              <form className="store-front__checkout-form" onSubmit={handleCheckout}>
                <h3>{isAuthenticated ? 'Datos de envío' : 'Datos para el pedido'}</h3>
                {!store?.phone?.trim() && !mercadoPagoEnabled ? (
                  <p className="store-front__checkout-whatsapp-hint">
                    Esta tienda aún no configuró WhatsApp ni Mercado Pago para recibir pedidos.
                  </p>
                ) : null}
                {!isAuthenticated ? (
                  <>
                    <label>
                      Nombre
                      <input
                        required
                        value={checkoutForm.customer_name}
                        onChange={(e) => setCheckoutForm((f) => ({ ...f, customer_name: e.target.value }))}
                      />
                    </label>
                    <label>
                      Email
                      <input
                        type="email"
                        required
                        value={checkoutForm.customer_email}
                        onChange={(e) => setCheckoutForm((f) => ({ ...f, customer_email: e.target.value }))}
                      />
                    </label>
                  </>
                ) : null}
                <fieldset className="store-front__payment-methods">
                  <legend>Forma de pago</legend>
                  {store?.phone?.trim() ? (
                    <label className="store-front__payment-option">
                      <input
                        type="radio"
                        name="payment_method"
                        value="whatsapp"
                        checked={paymentMethod === 'whatsapp'}
                        onChange={() => setPaymentMethod('whatsapp')}
                      />
                      <span>Pedir por WhatsApp</span>
                    </label>
                  ) : null}
                  {mercadoPagoEnabled ? (
                    <label className="store-front__payment-option">
                      <input
                        type="radio"
                        name="payment_method"
                        value="mercadopago"
                        checked={paymentMethod === 'mercadopago'}
                        onChange={() => setPaymentMethod('mercadopago')}
                      />
                      <span>Tarjeta / Mercado Pago</span>
                    </label>
                  ) : (
                    <p className="store-front__checkout-whatsapp-hint">
                      Pagos con tarjeta no disponibles. El dueño debe configurar Mercado Pago en el panel de la tienda.
                    </p>
                  )}
                </fieldset>
                <label>
                  Teléfono {paymentMethod === 'whatsapp' ? '/ WhatsApp' : ''}
                  <input
                    required={paymentMethod === 'whatsapp'}
                    inputMode="tel"
                    placeholder="Ej: 11 2345-6789"
                    value={checkoutForm.phone}
                    onChange={(e) => setCheckoutForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </label>
                <label>
                  Dirección (opcional)
                  <textarea
                    rows={3}
                    value={checkoutForm.address}
                    onChange={(e) => setCheckoutForm((f) => ({ ...f, address: e.target.value }))}
                  />
                </label>
                <button
                  type="submit"
                  className={
                    paymentMethod === 'mercadopago'
                      ? 'store-front__cta store-front__cta--mercadopago'
                      : 'store-front__cta store-front__cta--whatsapp'
                  }
                  disabled={submitting || (!store?.phone?.trim() && !mercadoPagoEnabled)}
                >
                  {submitting
                    ? 'Procesando…'
                    : paymentMethod === 'mercadopago'
                      ? 'Pagar con Mercado Pago'
                      : 'Enviar pedido por WhatsApp'}
                </button>
                <p className="store-front__checkout-whatsapp-hint">
                  {paymentMethod === 'mercadopago'
                    ? 'Serás redirigido a Mercado Pago para pagar con tarjeta, débito o saldo.'
                    : 'Se registra el pedido y se abre WhatsApp con el detalle para la tienda.'}
                </p>
                {paymentMethod === 'mercadopago' && store?.mercado_pago_test_mode ? (
                  <p
                    className="store-front__checkout-whatsapp-hint"
                    style={{
                      color: '#92400e',
                      background: '#fffbeb',
                      padding: '12px',
                      borderRadius: 8,
                      border: '1px solid #fcd34d',
                    }}
                  >
                    <strong>Modo prueba (TEST-):</strong> pagá en incógnito con una cuenta comprador de prueba de
                    Mercado Pago. Si usás tu cuenta real, verás &quot;Una de las partes es de prueba&quot;.
                  </p>
                ) : null}
              </form>
            </aside>
          </div>
        )}
      </section>

      <footer className="store-front__footer">
        <p>© {new Date().getFullYear()} {store?.name || ''}</p>
        <Link to={base}>Volver a la tienda</Link>
      </footer>
    </main>
  );
}
