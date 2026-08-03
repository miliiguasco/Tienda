import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStorePaths } from '../../hooks/useStorePaths';
import { confirmCustomerPasswordReset } from '../services/customerAuthService';
import '../../styles/storeFront.css';

export default function CustomerResetPasswordPage() {
  const navigate = useNavigate();
  const { uid, token } = useParams();
  const { base } = useStorePaths();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <main className="store-front store-front--centered">
      <div className="store-front__auth-card">
        <h1>Nueva contraseña</h1>
        <p style={{ color: '#64748b' }}>Elegí una contraseña nueva para tu cuenta de comprador.</p>

        {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}
        {message ? <div className="owner-alert" style={{ background: '#ecfdf5', color: '#065f46' }}>{message}</div> : null}

        {!message ? (
          <form
            className="store-front__checkout-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (password !== confirm) {
                setError('Las contraseñas no coinciden.');
                return;
              }
              setLoading(true);
              setError('');
              try {
                const data = await confirmCustomerPasswordReset({
                  uid,
                  token,
                  password,
                });
                setMessage(data.detail);
                window.setTimeout(() => navigate(`${base}/ingresar`, { replace: true }), 2000);
              } catch (err) {
                setError(err?.message || 'No se pudo restablecer la contraseña.');
              } finally {
                setLoading(false);
              }
            }}
          >
            <label>
              Nueva contraseña
              <input
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <label>
              Repetir contraseña
              <input
                type="password"
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="store-front__cta" disabled={loading}>
              {loading ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        ) : null}

        <p style={{ marginTop: 16 }}>
          <Link to={`${base}/ingresar`}>Ir a ingresar</Link>
        </p>
      </div>
    </main>
  );
}
