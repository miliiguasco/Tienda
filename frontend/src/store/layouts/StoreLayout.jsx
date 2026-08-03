import { Outlet, useParams } from 'react-router-dom';
import { StoreCartProvider } from '../cart/CartContext';

export default function StoreLayout() {
  const { slug, storeId } = useParams();
  const storeKey = slug || `id-${storeId}`;

  return (
    <StoreCartProvider storeKey={storeKey}>
      <Outlet />
    </StoreCartProvider>
  );
}
