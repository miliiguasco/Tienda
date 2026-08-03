import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPriceDisplay } from '../../shared/utils/currency';
import { catalogProductId, saveCatalogReturn } from '../utils/catalogScroll';
import { AddToCartButton } from './AddToCartButton';

function getImageUrls(product) {
  if (Array.isArray(product.image_urls) && product.image_urls.length) {
    return product.image_urls;
  }
  if (product.image_url) return [product.image_url];
  return [];
}

export function ProductCard({
  product,
  storeSlug,
  storeId,
  catalogPage = 1,
  categoryFilter = '',
  searchQuery = '',
}) {
  const outOfStock = !product.stock || product.stock <= 0;
  const hasMultipleSizes = Array.isArray(product.sizes) && product.sizes.length > 1;
  const urls = useMemo(() => getImageUrls(product), [product]);

  const [index, setIndex] = useState(0);
  const current = urls[index] ?? null;
  const hasMany = urls.length > 1;

  const productPath = storeSlug
    ? `/tienda/${storeSlug}/producto/${product.id}`
    : `/store/${storeId}/producto/${product.id}`;
  const storeKey = storeSlug || `id-${storeId}`;

  function rememberCatalogReturn() {
    saveCatalogReturn(storeKey, {
      productId: product.id,
      page: catalogPage,
      category: categoryFilter,
      q: searchQuery,
    });
  }

  return (
    <article className="store-front__product-card" id={catalogProductId(product.id)}>
      <Link to={productPath} className="store-front__product-card-link" onClick={rememberCatalogReturn}>
        <div className="store-front__product-image">
          {current ? (
            <>
              <img src={current} alt={product.name} />
              {hasMany ? (
                <>
                  <span className="store-front__product-image-count">{urls.length} fotos</span>
                  <div className="store-front__product-image-nav">
                    <button
                      type="button"
                      aria-label="Imagen anterior"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIndex((i) => (i - 1 + urls.length) % urls.length);
                      }}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      aria-label="Imagen siguiente"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIndex((i) => (i + 1) % urls.length);
                      }}
                    >
                      ›
                    </button>
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <span className="store-front__product-placeholder" aria-hidden="true">
              Sin imagen
            </span>
          )}
        </div>
        <div className="store-front__product-body">
          <h3>{product.name}</h3>
          {product.category_name ? (
            <p className="store-front__product-card-category">{product.category_name}</p>
          ) : null}
          <p>{product.description || 'Producto disponible en nuestra tienda.'}</p>
        </div>
      </Link>
      <div className="store-front__product-footer">
        <span>{formatPriceDisplay(product.price)}</span>
        <div className="store-front__product-footer-actions">
          <Link to={productPath} className="store-front__product-view-btn" onClick={rememberCatalogReturn}>
            Ver
          </Link>
          {!outOfStock && !hasMultipleSizes ? (
            <AddToCartButton product={product} className="store-front__product-add-btn">
              Agregar
            </AddToCartButton>
          ) : null}
        </div>
      </div>
    </article>
  );
}
