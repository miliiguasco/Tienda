import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../CustomerAuthProvider';
import { customerRegister } from '../services/customerAuthService';
import { useStorePaths } from '../../hooks/useStorePaths';
import '../../styles/storeFront.css';

export default function CustomerRegisterPage() {
  const navigate = useNavigate();
  const { base, cartPath } = useStorePaths();
  const { isAuthenticated, login } = useCustomerAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={cartPath} replace />;
  }

  function updateField(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  return (
    <main className="store-front store-front--centered">
      <div className="store-front__auth-card">
        <h1>Crear cuenta</h1>
        <p style={{ color: '#64748b' }}>Registrate para comprar más rápido en esta tienda.</p>

        {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}

        <form
          className="store-front__checkout-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError('');
            try {
              const data = await customerRegister({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
                phone: form.phone.trim(),
                address: form.address.trim(),
              });
              login({
                access: data.access,
                refresh: data.refresh,
                customer: data.customer,
              });
              navigate(cartPath, { replace: true });
            } catch (err) {
              setError(err?.message || 'No se pudo crear la cuenta.');
            } finally {
              setLoading(false);
            }
          }}
        >
          <label>
            Nombre
            <input name="name" value={form.name} onChange={updateField} required />
          </label>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={updateField} required />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              minLength={8}
              value={form.password}
              onChange={updateField}
              required
            />
          </label>
          <label>
            Teléfono (opcional)
            <input name="phone" value={form.phone} onChange={updateField} />
          </label>
          <label>
            Dirección (opcional)
            <textarea name="address" rows={2} value={form.address} onChange={updateField} />
          </label>
          <button type="submit" className="store-front__cta" disabled={loading}>
            {loading ? 'Creando cuenta…' : 'Registrarme'}
          </button>
        </form>

        <p style={{ marginTop: 16 }}>
          ¿Ya tenés cuenta? <Link to={`${base}/ingresar`}>Ingresar</Link>
        </p>
        <p>
          <Link to={base}>Volver a la tienda</Link>
        </p>
      </div>
    </main>
  );
}
