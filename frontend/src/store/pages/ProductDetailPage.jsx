import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '../../shared/components/LoadingState';
import { ErrorAlert } from '../../shared/components/ErrorAlert';
import { formatPriceDisplay } from '../../shared/utils/currency';
import { getSizeStock } from '../../shared/constants/sizePresets';
import { AddToCartButton } from '../components/AddToCartButton';
import { StoreCartLink } from '../components/StoreCartLink';
import { StoreCustomerNav } from '../components/StoreCustomerNav';
import { useStorePaths } from '../hooks/useStorePaths';
import {
  fetchPublicProductBySlug,
  fetchPublicProductByStoreId,
  fetchPublicStoreById,
  fetchPublicStoreBySlug,
} from '../services/storefrontService';
import { saveCatalogReturn } from '../utils/catalogScroll';
import '../styles/storeFront.css';

function getImageUrls(product) {
  if (Array.isArray(product.image_urls) && product.image_urls.length) {
    return product.image_urls;
  }
  if (product.image_url) return [product.image_url];
  return [];
}

export default function ProductDetailPage() {
  const { slug, storeId, productId } = useParams();
  const mode = slug ? 'slug' : storeId ? 'id' : null;
  const { base: storePath } = useStorePaths();
  const catalogHref = `${storePath}#productos`;

  const [store, setStore] = useState(null);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');

  useEffect(() => {
    if (!mode || !productId) {
      setLoading(false);
      setError('Producto no encontrado.');
      return undefined;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        let storeData;
        let productData;
        if (mode === 'slug') {
          [storeData, productData] = await Promise.all([
            fetchPublicStoreBySlug(slug),
            fetchPublicProductBySlug(slug, productId),
          ]);
        } else {
          [storeData, productData] = await Promise.all([
            fetchPublicStoreById(storeId),
            fetchPublicProductByStoreId(storeId, productId),
          ]);
        }
        if (cancelled) return;
        setStore(storeData);
        setProduct(productData);
        setImageIndex(0);
        const sizes = productData?.sizes || [];
        if (sizes.length === 1) {
          setSelectedSize(sizes[0].label);
        } else {
          setSelectedSize('');
        }
      } catch (e) {
        if (cancelled) return;
        setStore(null);
        setProduct(null);
        setError(e?.message || 'No se pudo cargar el producto.');
      } finally {
        if (!cancelled) {
          setLoading(false);
          window.scrollTo(0, 0);
          document.documentElement.scrollTop = 0;
          document.body.scrollTop = 0;
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [mode, slug, storeId, productId]);

  useEffect(() => {
    if (!product?.id || !mode) return undefined;
    const key = slug || `id-${storeId}`;
    saveCatalogReturn(key, { productId: product.id });
    return () => {
      saveCatalogReturn(key, { productId: product.id });
    };
  }, [product?.id, mode, slug, storeId]);

  const imageUrls = useMemo(() => (product ? getImageUrls(product) : []), [product]);
  const currentImage = imageUrls[imageIndex] ?? null;
  const hasSizes = Array.isArray(product?.sizes) && product.sizes.length > 0;
  const needsSizeSelection = hasSizes && product.sizes.length > 1 && !selectedSize;
  const sizeLabel =
    selectedSize || (hasSizes && product?.sizes.length === 1 ? product.sizes[0].label : '');
  const sizeStock = product && sizeLabel ? getSizeStock(product, sizeLabel) : 0;
  const outOfStock = !needsSizeSelection && sizeStock <= 0;

  function isSameAsProductName(text) {
    if (!product?.name || !text) return false;
    return text.trim().toLowerCase() === product.name.trim().toLowerCase();
  }

  const descriptionText = (product?.description || '').trim();
  const showDescription = descriptionText && !isSameAsProductName(descriptionText);
  const showCategory = product?.category_name && !isSameAsProductName(product.category_name);

  if (loading) {
    return (
      <main className="store-front store-front--centered">
        <LoadingState message="Cargando producto…" />
      </main>
    );
  }

  if (error || !product || !store) {
    return (
      <main className="store-front store-front--centered">
        <ErrorAlert message={error || 'Producto no encontrado.'} />
        <p style={{ marginTop: 16, textAlign: 'center' }}>
          <Link to={storePath}>Volver a la tienda</Link>
        </p>
      </main>
    );
  }

  return (
    <main className="store-front">
      <header className="store-front__header store-front__header--compact">
        <div className="store-front__header-inner">
          <div className="store-front__brand">
            {store.logo_url ? (
              <img src={store.logo_url} alt="" className="store-front__logo" />
            ) : (
              <div className="store-front__logo store-front__logo--fallback">{store.name.charAt(0)}</div>
            )}
            <div>
              <p className="store-front__brand-kicker">{store.name}</p>
            </div>
          </div>
          <nav className="store-front__header-nav">
            <Link to={catalogHref} className="store-front__back-link">
              ← Volver al catálogo
            </Link>
            <StoreCustomerNav />
            <StoreCartLink />
          </nav>
        </div>
      </header>

      <section className="store-front__product-detail">
        <div className="store-front__product-detail-grid">
          <div className="store-front__product-detail-gallery">
            <div className="store-front__product-detail-main-image">
              {currentImage ? (
                <img src={currentImage} alt={product.name} />
              ) : (
                <span className="store-front__product-placeholder">Sin imagen</span>
              )}
              {imageUrls.length > 1 ? (
                <div className="store-front__product-image-nav">
                  <button
                    type="button"
                    aria-label="Imagen anterior"
                    onClick={() => setImageIndex((i) => (i - 1 + imageUrls.length) % imageUrls.length)}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Imagen siguiente"
                    onClick={() => setImageIndex((i) => (i + 1) % imageUrls.length)}
                  >
                    ›
                  </button>
                </div>
              ) : null}
            </div>
            {imageUrls.length > 1 ? (
              <div className="store-front__product-detail-thumbs">
                {imageUrls.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    className={
                      idx === imageIndex
                        ? 'store-front__product-detail-thumb is-active'
                        : 'store-front__product-detail-thumb'
                    }
                    onClick={() => setImageIndex(idx)}
                    aria-label={`Ver imagen ${idx + 1}`}
                  >
                    <img src={url} alt="" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="store-front__product-detail-info">
            <p className="store-front__section-overline">Producto</p>
            <h2>{product.name}</h2>
            <p className="store-front__product-detail-price">{formatPriceDisplay(product.price)}</p>
            {hasSizes && product.sizes.length > 1 ? (
              <div className="store-front__size-picker">
                <p className="store-front__size-picker-label">Talle</p>
                <div className="store-front__size-picker-options">
                  {product.sizes.map((row) => {
                    const rowStock = Number(row.stock) || 0;
                    const isActive = selectedSize === row.label;
                    return (
                      <button
                        key={row.label}
                        type="button"
                        className={
                          isActive
                            ? 'store-front__size-option is-active'
                            : 'store-front__size-option'
                        }
                        disabled={rowStock <= 0}
                        onClick={() => setSelectedSize(row.label)}
                      >
                        {row.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {!needsSizeSelection ? (
              <>
                <p className="store-front__product-detail-stock">
                  {outOfStock
                    ? 'Sin stock'
                    : hasSizes && sizeLabel
                      ? `${sizeStock} disponibles en talle ${sizeLabel}`
                      : `${product.stock} unidades disponibles`}
                </p>
                <AddToCartButton product={product} selectedSize={selectedSize} />
              </>
            ) : (
              <p className="store-front__product-detail-hint">Seleccioná un talle para ver disponibilidad.</p>
            )}
            {showCategory ? (
              <p className="store-front__product-detail-category">{product.category_name}</p>
            ) : null}
            {showDescription ? (
              <p className="store-front__product-detail-description">{descriptionText}</p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
