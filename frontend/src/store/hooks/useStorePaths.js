import { useParams } from 'react-router-dom';

export function useStorePaths() {
  const { slug, storeId } = useParams();
  const base = slug ? `/tienda/${slug}` : `/store/${storeId}`;
  return {
    slug: slug || null,
    storeId: storeId || null,
    storeKey: slug || `id-${storeId}`,
    base,
    cartPath: `${base}/carrito`,
  };
}
