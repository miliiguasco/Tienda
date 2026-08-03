import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../CustomerAuthProvider';
import { customerLogin, fetchCustomerProfile } from '../services/customerAuthService';
import { useStorePaths } from '../../hooks/useStorePaths';
import '../../styles/storeFront.css';

export default function CustomerLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { base, cartPath } = useStorePaths();
  const { isAuthenticated, login } = useCustomerAuth();

  const from = useMemo(
    () => location.state?.from?.pathname || cartPath,
    [location.state, cartPath],
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  return (
    <main className="store-front store-front--centered">
      <div className="store-front__auth-card">
        <h1>Ingresar</h1>
        <p style={{ color: '#64748b' }}>Accedé a tu cuenta de comprador para agilizar tus pedidos.</p>

        {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}

        <form
          className="store-front__checkout-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError('');
            try {
              const data = await customerLogin({ email: email.trim(), password });
              const profile = await fetchCustomerProfile();
              login({
                access: data.access,
                refresh: data.refresh,
                customer: profile,
              });
              navigate(from, { replace: true });
            } catch (err) {
              setError(err?.message || 'No se pudo iniciar sesión.');
            } finally {
              setLoading(false);
            }
          }}
        >
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <p style={{ margin: '0 0 8px', textAlign: 'right' }}>
            <Link to={`${base}/recuperar-clave`}>¿Olvidaste tu contraseña?</Link>
          </p>
          <button type="submit" className="store-front__cta" disabled={loading}>
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        <p style={{ marginTop: 16 }}>
          ¿No tenés cuenta? <Link to={`${base}/registro`}>Crear cuenta</Link>
        </p>
        <p>
          <Link to={base}>Volver a la tienda</Link>
        </p>
      </div>
    </main>
  );
}
