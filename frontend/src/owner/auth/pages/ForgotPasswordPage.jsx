import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestOwnerPasswordReset } from '../services/authService';
import '../../../shared/styles/ownerPanel.css';

export default function OwnerForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <div style={{ maxWidth: 420, margin: '64px auto', padding: 16 }}>
      <h2 style={{ marginTop: 0 }}>Recuperar contraseña</h2>
      <p style={{ color: '#64748b' }}>
        Ingresá el email de tu cuenta de dueño. Te enviaremos un enlace para elegir una nueva contraseña.
      </p>

      {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}
      {message ? (
        <div className="owner-alert" style={{ background: '#ecfdf5', color: '#065f46' }}>
          {message}
        </div>
      ) : null}

      <form
        className="owner-form"
        style={{ marginTop: 16 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          setError('');
          setMessage('');
          try {
            const data = await requestOwnerPasswordReset({ email: email.trim() });
            setMessage(data.detail);
            setEmail('');
          } catch (err) {
            setError(err?.message || 'No se pudo procesar la solicitud.');
          } finally {
            setLoading(false);
          }
        }}
      >
        <label style={{ display: 'grid', gap: 6 }}>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button type="submit" className="owner-btn owner-btn--primary" disabled={loading}>
          {loading ? 'Enviando…' : 'Enviar enlace'}
        </button>
      </form>

      <p style={{ marginTop: 16 }}>
        <Link to="/owner/login">Volver a ingresar</Link>
      </p>
    </div>
  );
}
