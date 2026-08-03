import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/useAuth';
import { ownerLogin } from '../services/authService';
import { LoginForm } from '../components/LoginForm';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = useMemo(() => location.state?.from?.pathname || '/owner', [location.state]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  return (
    <div style={{ maxWidth: 420, margin: '64px auto', padding: 16 }}>
      <h2 style={{ marginBottom: 6 }}>Owner Login</h2>
      <p style={{ marginTop: 0, color: '#555' }}>Accedé a tu panel privado para administrar tu tienda.</p>

      <LoginForm
        isSubmitting={isSubmitting}
        error={error}
        onSubmit={async ({ email, password }) => {
          setIsSubmitting(true);
          setError('');
          try {
            const data = await ownerLogin({ email, password });
            const access = data?.access || data?.access_token;
            const refresh = data?.refresh || data?.refresh_token;

            if (!access) throw new Error('Respuesta inválida: falta access token.');

            login({ access, refresh });
            navigate(from, { replace: true });
          } catch (e) {
            setError(e?.message || 'No se pudo iniciar sesión.');
          } finally {
            setIsSubmitting(false);
          }
        }}
      />
    </div>
  );
}

