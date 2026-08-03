import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../../shared/services/apiClient';
import '../../../shared/styles/ownerPanel.css';

export default function StorePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [data, setData] = useState({
    name: '',
    slug: '',
    description: '',
    contact_email: '',
    phone: '',
    address: '',
    logo_url: null,
    banner_url: null,
    mercado_pago_enabled: false,
    mercado_pago_access_token: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiRequest('/api/owner/store/')
      .then((store) => {
        setData((d) => ({ ...d, ...store, mercado_pago_access_token: '' }));
      })
      .catch((err) => setError(err.message || 'Error al cargar'))
      .finally(() => setLoading(false));
  }, []);

  function handleInput(e) {
    const { name, value } = e.target;
    setData((d) => ({ ...d, [name]: value }));
  }

  function handleLogoChange(e) {
    const f = e.target.files && e.target.files[0];
    setLogoFile(f || null);
    if (f) {
      setData((d) => ({ ...d, logo_url: URL.createObjectURL(f) }));
    }
  }

  function handleBannerChange(e) {
    const f = e.target.files && e.target.files[0];
    setBannerFile(f || null);
    if (f) {
      setData((d) => ({ ...d, banner_url: URL.createObjectURL(f) }));
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess('');

    try {
      let json;

      if (logoFile || bannerFile) {
        const form = new FormData();
        form.append('name', data.name || '');
        form.append('description', data.description || '');
        form.append('contact_email', data.contact_email || '');
        form.append('phone', data.phone || '');
        form.append('address', data.address || '');
        if (data.mercado_pago_access_token && data.mercado_pago_access_token.trim()) {
          form.append('mercado_pago_access_token', data.mercado_pago_access_token.trim());
        }
        if (logoFile) form.append('logo', logoFile);
        if (bannerFile) form.append('banner', bannerFile);
        json = await apiRequest('/api/owner/store/', { method: 'PATCH', body: form });
      } else {
        const body = {
          name: data.name || '',
          description: data.description || '',
          contact_email: data.contact_email || '',
          phone: data.phone || '',
          address: data.address || '',
        };
        if (data.mercado_pago_access_token && data.mercado_pago_access_token.trim()) {
          body.mercado_pago_access_token = data.mercado_pago_access_token.trim();
        }
        json = await apiRequest('/api/owner/store/', { method: 'PATCH', body });
      }

      setData((d) => ({
        ...d,
        ...json,
        mercado_pago_access_token: '',
      }));
      setLogoFile(null);
      setBannerFile(null);
      setSuccess(
        json.mercado_pago_enabled
          ? 'Guardado. Mercado Pago activo: tus clientes ya pueden pagar con tarjeta.'
          : 'Guardado correctamente.',
      );
    } catch (err) {
      setError(err.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  async function handleDisableMercadoPago() {
    setSaving(true);
    setError(null);
    setSuccess('');
    try {
      const json = await apiRequest('/api/owner/store/', {
        method: 'PATCH',
        body: { mercado_pago_access_token: '' },
      });
      setData((d) => ({
        ...d,
        ...json,
        mercado_pago_access_token: '',
      }));
      setSuccess('Mercado Pago desactivado para esta tienda.');
    } catch (err) {
      setError(err.message || 'No se pudo desactivar Mercado Pago.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div>Cargando...</div>;

  const publicPath = data.slug ? `/tienda/${data.slug}` : '';
  const publicUrl = publicPath ? `${window.location.origin}${publicPath}` : '';

  return (
    <div className="owner-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h2>Información de la tienda</h2>
        {publicPath ? (
          <Link to={publicPath} className="owner-btn owner-btn--secondary" target="_blank" rel="noreferrer">
            Ver mi tienda
          </Link>
        ) : null}
      </div>
      {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}
      {success ? <div className="owner-alert" style={{ background: '#dcfce7', color: '#166534' }}>{success}</div> : null}
      {publicPath ? (
        <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: 14 }}>
          Tu página pública:{' '}
          <a href={publicUrl} target="_blank" rel="noreferrer">
            {publicUrl}
          </a>
        </p>
      ) : null}
      <form onSubmit={handleSave} className="owner-form">
        <label>
          Nombre
          <input name="name" value={data.name || ''} onChange={handleInput} />
        </label>

        <label>
          Descripción
          <textarea name="description" value={data.description || ''} onChange={handleInput} />
        </label>

        <label>
          Email de contacto
          <input name="contact_email" value={data.contact_email || ''} onChange={handleInput} />
        </label>

        <label>
          Teléfono / WhatsApp
          <input name="phone" value={data.phone || ''} onChange={handleInput} placeholder="Ej: 11 2345-6789" />
        </label>

        <fieldset className="owner-mp-config">
          <legend>Pagos con tarjeta (Mercado Pago)</legend>
          <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: 14 }}>
            {data.mercado_pago_enabled ? (
              <>
                <strong style={{ color: '#166534' }}>Activo.</strong> En el carrito aparece la opción{' '}
                <em>Tarjeta / Mercado Pago</em>.
              </>
            ) : (
              'Pegá tu Access Token para que aparezca la opción de pagar con tarjeta en el carrito.'
            )}
          </p>
          <label>
            Access Token de Mercado Pago
            <input
              name="mercado_pago_access_token"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder={data.mercado_pago_enabled ? 'Pegá uno nuevo solo si querés cambiarlo' : 'TEST-xxxxxxxx...'}
              value={data.mercado_pago_access_token || ''}
              onChange={handleInput}
            />
          </label>
          <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 13 }}>
            1. Entrá a{' '}
            <a href="https://www.mercadopago.com.ar/developers/panel/app" target="_blank" rel="noreferrer">
              Mercado Pago Developers
            </a>
            <br />
            2. Copiá el <strong>Access Token</strong> completo (empieza con <code>APP_USR-</code> o{' '}
            <code>TEST-</code>)
            <br />
            3. Pegalo acá y guardá.
          </p>
          <details style={{ marginTop: 12, fontSize: 13, color: '#64748b' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Cómo probar pagos sin cobrar de verdad</summary>
            <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
              <li>En Developers → <strong>Cuentas de prueba</strong>, creá un vendedor y un comprador.</li>
              <li>Iniciá sesión en Developers con el <strong>vendedor de prueba</strong>.</li>
              <li>Copiá su Access Token de producción (<code>APP_USR-</code>) y pegalo acá.</li>
              <li>Al pagar en el carrito, abrí Mercado Pago en <strong>incógnito</strong> e ingresá con el comprador de prueba.</li>
            </ol>
            <p style={{ margin: '8px 0 0' }}>
              Si mezclás cuenta real con credenciales de prueba (o al revés), Mercado Pago muestra: &quot;Una de las
              partes es de prueba&quot;.
            </p>
          </details>
          {data.mercado_pago_test_mode ? (
            <p style={{ margin: '12px 0 0', color: '#92400e', fontSize: 13, background: '#fffbeb', padding: 12, borderRadius: 8 }}>
              Token <code>TEST-</code> detectado: solo sirve con cuentas de prueba en incógnito.
            </p>
          ) : data.mercado_pago_enabled ? (
            <p style={{ margin: '12px 0 0', color: '#166534', fontSize: 13 }}>
              Credenciales de producción: tus clientes pagan con su cuenta real de Mercado Pago.
            </p>
          ) : null}
          {data.mercado_pago_enabled ? (
            <button
              type="button"
              className="owner-btn owner-btn--secondary"
              style={{ marginTop: 12 }}
              disabled={saving}
              onClick={handleDisableMercadoPago}
            >
              Desactivar Mercado Pago
            </button>
          ) : null}
        </fieldset>

        <label>
          Dirección
          <textarea name="address" value={data.address || ''} onChange={handleInput} />
        </label>

        <label>
          Logo
          <input type="file" accept="image/*" onChange={handleLogoChange} />
        </label>
        {data.logo_url ? (
          <div className="owner-image-preview">
            <img src={data.logo_url} alt="logo" style={{ maxWidth: 200, maxHeight: 100 }} />
          </div>
        ) : null}

        <label>
          Banner
          <input type="file" accept="image/*" onChange={handleBannerChange} />
        </label>
        {data.banner_url ? (
          <div className="owner-image-preview">
            <img src={data.banner_url} alt="banner" style={{ maxWidth: '100%', maxHeight: 200 }} />
          </div>
        ) : null}

        <div style={{ marginTop: 12 }}>
          <button type="submit" disabled={saving} className="owner-btn owner-btn--primary">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
