import { Link } from 'react-router-dom';
import { useCart } from '../cart/CartContext';
import { useStorePaths } from '../hooks/useStorePaths';

export function StoreCartLink() {
  const { itemCount } = useCart();
  const { cartPath } = useStorePaths();

  return (
    <Link to={cartPath} className="store-front__cart-link">
      Carrito
      {itemCount > 0 ? <span className="store-front__cart-badge">{itemCount}</span> : null}
    </Link>
  );
}
