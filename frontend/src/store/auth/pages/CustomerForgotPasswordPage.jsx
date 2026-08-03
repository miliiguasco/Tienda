import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStorePaths } from '../../hooks/useStorePaths';
import { requestCustomerPasswordReset } from '../services/customerAuthService';
import '../../styles/storeFront.css';

export default function CustomerForgotPasswordPage() {
  const { base } = useStorePaths();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <main className="store-front store-front--centered">
      <div className="store-front__auth-card">
        <h1>Recuperar contraseña</h1>
        <p style={{ color: '#64748b' }}>
          Ingresá el email de tu cuenta de comprador. Te enviaremos un enlace para elegir una nueva contraseña.
        </p>

        {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}
        {message ? <div className="owner-alert" style={{ background: '#ecfdf5', color: '#065f46' }}>{message}</div> : null}

        <form
          className="store-front__checkout-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError('');
            setMessage('');
            try {
              const data = await requestCustomerPasswordReset({
                email: email.trim(),
                store_base_path: base,
              });
              setMessage(data.detail);
              setEmail('');
            } catch (err) {
              setError(err?.message || 'No se pudo procesar la solicitud.');
            } finally {
              setLoading(false);
            }
          }}
        >
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button type="submit" className="store-front__cta" disabled={loading}>
            {loading ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>

        <p style={{ marginTop: 16 }}>
          <Link to={`${base}/ingresar`}>Volver a ingresar</Link>
        </p>
      </div>
    </main>
  );
}
