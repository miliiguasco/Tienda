import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { confirmOwnerPasswordReset } from '../services/authService';
import '../../../shared/styles/ownerPanel.css';

export default function OwnerResetPasswordPage() {
  const navigate = useNavigate();
  const { uid, token } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <div style={{ maxWidth: 420, margin: '64px auto', padding: 16 }}>
      <h2 style={{ marginTop: 0 }}>Nueva contraseña</h2>
      <p style={{ color: '#64748b' }}>Elegí una contraseña nueva para tu panel de dueño.</p>

      {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}
      {message ? (
        <div className="owner-alert" style={{ background: '#ecfdf5', color: '#065f46' }}>
          {message}
        </div>
      ) : null}

      {!message ? (
        <form
          className="owner-form"
          style={{ marginTop: 16 }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (password !== confirm) {
              setError('Las contraseñas no coinciden.');
              return;
            }
            setLoading(true);
            setError('');
            try {
              const data = await confirmOwnerPasswordReset({ uid, token, password });
              setMessage(data.detail);
              window.setTimeout(() => navigate('/owner/login', { replace: true }), 2000);
            } catch (err) {
              setError(err?.message || 'No se pudo restablecer la contraseña.');
            } finally {
              setLoading(false);
            }
          }}
        >
          <label style={{ display: 'grid', gap: 6 }}>
            Nueva contraseña
            <input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Repetir contraseña
            <input
              type="password"
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="owner-btn owner-btn--primary" disabled={loading}>
            {loading ? 'Guardando…' : 'Guardar contraseña'}
          </button>
        </form>
      ) : null}

      <p style={{ marginTop: 16 }}>
        <Link to="/owner/login">Ir a ingresar</Link>
      </p>
    </div>
  );
}
