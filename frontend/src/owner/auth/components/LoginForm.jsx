import { Link } from 'react-router-dom';
import { useState } from 'react';

export function LoginForm({ onSubmit, isSubmitting, error }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = email.trim().length > 0 && password.length > 0 && !isSubmitting;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit) return;
        onSubmit({ email: email.trim(), password });
      }}
      style={{ display: 'grid', gap: 12 }}
    >
      <label style={{ display: 'grid', gap: 6 }}>
        <span>Email</span>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          autoComplete="email"
          required
        />
      </label>

      <label style={{ display: 'grid', gap: 6 }}>
        <span>Contraseña</span>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          autoComplete="current-password"
          required
        />
      </label>

      <p style={{ margin: 0, textAlign: 'right' }}>
        <Link to="/owner/recuperar-clave" style={{ fontSize: 14 }}>
          ¿Olvidaste tu contraseña?
        </Link>
      </p>

      {error ? (
        <div role="alert" style={{ color: '#b00020', fontSize: 14 }}>
          {error}
        </div>
      ) : null}

      <button type="submit" disabled={!canSubmit}>
        {isSubmitting ? 'Ingresando…' : 'Ingresar'}
      </button>
    </form>
  );
}

