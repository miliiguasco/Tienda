import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setPlatformTokens } from '../../../shared/utils/platformStorage';
import { platformLogin } from '../../stores/services/platformStoreService';
import '../../../shared/styles/ownerPanel.css';

export default function PlatformLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <div style={{ maxWidth: 420, margin: '64px auto', padding: 16 }}>
      <h2>Admin plataforma</h2>
      <p style={{ color: '#64748b' }}>Ingresá con tu usuario staff de Django (email o nombre de usuario).</p>

      <form
        style={{ display: 'grid', gap: 12, marginTop: 16 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          setError('');
          try {
            const data = await platformLogin({ email: email.trim(), password });
            setPlatformTokens({ access: data.access, refresh: data.refresh });
            navigate('/platform/stores/new', { replace: true });
          } catch (err) {
            setError(err?.message || 'No se pudo iniciar sesión.');
          } finally {
            setLoading(false);
          }
        }}
      >
        {error ? (
          <div className="owner-alert owner-alert--error" role="alert">
            {error}
          </div>
        ) : null}
        <label style={{ display: 'grid', gap: 6 }}>
          Email o usuario admin
          <input type="text" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label style={{ display: 'grid', gap: 6 }}>
          Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" className="owner-btn owner-btn--primary" disabled={loading}>
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}
