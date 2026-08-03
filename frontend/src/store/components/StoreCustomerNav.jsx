import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../auth/CustomerAuthProvider';
import { useStorePaths } from '../hooks/useStorePaths';

export function StoreCustomerNav() {
  const { base } = useStorePaths();
  const { isAuthenticated, customer, logout } = useCustomerAuth();

  if (isAuthenticated) {
    return (
      <div className="store-front__customer-nav">
        <span className="store-front__customer-greeting">
          Hola, {customer?.name || customer?.email || 'comprador'}
        </span>
        <button type="button" className="store-front__customer-link" onClick={logout}>
          Salir
        </button>
      </div>
    );
  }

  return (
    <div className="store-front__customer-nav">
      <Link to={`${base}/ingresar`} className="store-front__customer-link">
        Ingresar
      </Link>
      <Link to={`${base}/registro`} className="store-front__customer-link store-front__customer-link--primary">
        Crear cuenta
      </Link>
    </div>
  );
}
