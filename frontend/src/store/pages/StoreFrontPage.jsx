import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { LoadingState } from '../../shared/components/LoadingState';
import { ErrorAlert } from '../../shared/components/ErrorAlert';
import { ProductCard } from '../components/ProductCard';
import { StoreCartLink } from '../components/StoreCartLink';
import { StoreCustomerNav } from '../components/StoreCustomerNav';
import {
  fetchPublicCategoriesBySlug,
  fetchPublicCategoriesByStoreId,
  fetchPublicProductsBySlug,
  fetchPublicProductsByStoreId,
  fetchPublicStoreById,
  fetchPublicStoreBySlug,
} from '../services/storefrontService';
import {
  clearCatalogReturn,
  peekCatalogReturn,
  scrollToCatalogProduct,
  scrollToProductsSection,
} from '../utils/catalogScroll';
import { parsePaginatedResponse, fetchAllPaginated } from '../../shared/utils/pagination';
import '../styles/storeFront.css';

const CATALOG_PAGE_SIZE = 12;
const CATEGORY_PAGE_SIZE = 100;

export default function StoreFrontPage() {
  const location = useLocation();
  const { storeId, slug: slugParam } = useParams();
  const [searchParams] = useSearchParams();

  const slug = slugParam || searchParams.get('slug') || '';
  const legacyStoreId = storeId || searchParams.get('store') || searchParams.get('storeId') || '';

  const mode = useMemo(() => {
    if (slug) return 'slug';
    if (legacyStoreId) return 'id';
    return null;
  }, [slug, legacyStoreId]);

  const storeKey = useMemo(() => {
    if (!mode) return '';
    return slug || `id-${legacyStoreId}`;
  }, [mode, slug, legacyStoreId]);

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const scrollToProductsAfterLoad = useRef(false);
  const pendingProductIdRef = useRef(null);
  const hasLoadedOnce = useRef(false);
  const prevStoreKeyRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!mode || !storeKey) {
      setCatalogReady(true);
      return undefined;
    }

    setCatalogReady(false);
    hasLoadedOnce.current = false;

    const ctx = peekCatalogReturn(storeKey);
    if (ctx?.productId) {
      pendingProductIdRef.current = ctx.productId;
      setPage(ctx.page ?? 1);
      setCategoryFilter(ctx.category ?? '');
      setSearchInput(ctx.q ?? '');
      setSearchQuery(ctx.q ?? '');
    }

    setCatalogReady(true);
  }, [mode, storeKey, location.key]);

  useEffect(() => {
    if (!mode || !storeKey) return undefined;

    function restoreFromCache(event) {
      if (!event.persisted) return;
      const ctx = peekCatalogReturn(storeKey);
      if (!ctx?.productId) return;
      pendingProductIdRef.current = ctx.productId;
      requestAnimationFrame(() => {
        if (!scrollToCatalogProduct(ctx.productId)) {
          scrollToProductsSection();
        } else {
          clearCatalogReturn(storeKey);
        }
      });
    }

    window.addEventListener('pageshow', restoreFromCache);
    return () => window.removeEventListener('pageshow', restoreFromCache);
  }, [mode, storeKey]);

  useEffect(() => {
    if (!storeKey) return undefined;

    const prevStoreKey = prevStoreKeyRef.current;
    prevStoreKeyRef.current = storeKey;
    if (prevStoreKey == null || prevStoreKey === storeKey) {
      return undefined;
    }

    setPage(1);
    setCategoryFilter('');
    setSearchInput('');
    setSearchQuery('');
    pendingProductIdRef.current = null;
    hasLoadedOnce.current = false;
    clearCatalogReturn(prevStoreKey);
    return undefined;
  }, [storeKey]);

  useEffect(() => {
    if (!mode || !catalogReady) {
      if (!mode) {
        setInitialLoading(false);
        setError('Indicá la tienda en la URL. Ejemplo: /tienda/mi-tienda');
      }
      return undefined;
    }

    let cancelled = false;
    const isFilterUpdate = hasLoadedOnce.current;

    async function load() {
      if (isFilterUpdate) {
        setProductsLoading(true);
      } else {
        setInitialLoading(true);
      }
      setError('');
      try {
        let storeData;
        let productsData;
        let categoriesData;
        const filterParams = {
          category: categoryFilter || undefined,
          q: searchQuery || undefined,
          page,
        };
        if (mode === 'slug') {
          [storeData, productsData, categoriesData] = await Promise.all([
            fetchPublicStoreBySlug(slug),
            fetchPublicProductsBySlug(slug, filterParams),
            fetchAllPaginated(
              (categoryPage) =>
                fetchPublicCategoriesBySlug(slug, { page: categoryPage, pageSize: CATEGORY_PAGE_SIZE }),
              CATEGORY_PAGE_SIZE,
            ),
          ]);
        } else {
          [storeData, productsData, categoriesData] = await Promise.all([
            fetchPublicStoreById(legacyStoreId),
            fetchPublicProductsByStoreId(legacyStoreId, filterParams),
            fetchAllPaginated(
              (categoryPage) =>
                fetchPublicCategoriesByStoreId(legacyStoreId, {
                  page: categoryPage,
                  pageSize: CATEGORY_PAGE_SIZE,
                }),
              CATEGORY_PAGE_SIZE,
            ),
          ]);
        }
        if (cancelled) return;
        setStore(storeData);
        const parsed = parsePaginatedResponse(productsData, CATALOG_PAGE_SIZE);
        setProducts(parsed.results);
        setTotalCount(parsed.totalCount);
        setTotalPages(parsed.totalPages);
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
        hasLoadedOnce.current = true;
      } catch (e) {
        if (cancelled) return;
        setStore(null);
        setProducts([]);
        setTotalCount(0);
        setTotalPages(1);
        setCategories([]);
        setError(e?.message || 'No se pudo cargar la tienda.');
      } finally {
        if (!cancelled) {
          setInitialLoading(false);
          setProductsLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [mode, slug, legacyStoreId, categoryFilter, searchQuery, page, catalogReady]);

  useEffect(() => {
    if (initialLoading || productsLoading || !store) return undefined;

    if (scrollToProductsAfterLoad.current) {
      scrollToProductsAfterLoad.current = false;
      scrollToProductsSection();
      return undefined;
    }

    const productId = pendingProductIdRef.current;
    if (!productId) return undefined;
    pendingProductIdRef.current = null;

    let frame = 0;
    frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!scrollToCatalogProduct(productId)) {
          scrollToProductsSection();
        }
        clearCatalogReturn(storeKey);
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [initialLoading, productsLoading, store, products, storeKey]);

  function handlePageChange(nextPage) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    scrollToProductsAfterLoad.current = true;
    setPage(nextPage);
  }

  function handleCategoryFilterChange(value) {
    scrollToProductsAfterLoad.current = true;
    setPage(1);
    setCategoryFilter(value);
  }

  function handleSearchInputChange(value) {
    scrollToProductsAfterLoad.current = true;
    setPage(1);
    setSearchInput(value);
  }

  if (!mode) {
    return (
      <main className="store-front">
        <div className="store-front__empty-state">
          <h1>Tienda online</h1>
          <p>Cada tienda tiene su URL propia, por ejemplo:</p>
          <code>/tienda/team-fitness</code>
          <p style={{ marginTop: 16 }}>
            <Link to="/platform/login">Administrar plataforma</Link>
          </p>
        </div>
      </main>
    );
  }

  if (initialLoading) {
    return (
      <main className="store-front store-front--centered">
        <LoadingState message="Cargando tienda…" />
      </main>
    );
  }

  if (error || !store) {
    return (
      <main className="store-front store-front--centered">
        <ErrorAlert message={error || 'Tienda no encontrada.'} />
      </main>
    );
  }

  const hasContact = store.contact_email || store.phone || store.address;

  return (
    <main className="store-front">
      <header className="store-front__header">
        <div className="store-front__header-inner">
          <div className="store-front__brand">
            {store.logo_url ? (
              <img src={store.logo_url} alt="" className="store-front__logo" />
            ) : (
              <div className="store-front__logo store-front__logo--fallback">{store.name.charAt(0)}</div>
            )}
            <div>
              <p className="store-front__brand-kicker">Tienda online</p>
              <h1>{store.name}</h1>
            </div>
          </div>
          <nav className="store-front__header-nav">
            <a href="#productos">Productos</a>
            {hasContact ? <a href="#contacto">Contacto</a> : null}
            <StoreCustomerNav />
            <StoreCartLink />
          </nav>
        </div>
      </header>

      <section className="store-front__banner">
        {store.banner_url ? (
          <img src={store.banner_url} alt={`Banner de ${store.name}`} />
        ) : (
          <div className="store-front__banner-fallback">
            <h2>{store.name}</h2>
          </div>
        )}
      </section>

      <section className="store-front__about">
        <div className="store-front__about-inner">
          <p className="store-front__section-overline">Sobre nosotros</p>
          <h2>Bienvenido a {store.name}</h2>
          <p>{store.description || 'Descubrí nuestros productos y encontrá lo que necesitás.'}</p>
          <a href="#productos" className="store-front__cta">
            Ver catálogo
          </a>
        </div>
      </section>

      <section className="store-front__products" id="productos">
        <div className="store-front__section-header">
          <div>
            <p className="store-front__section-overline">Catálogo</p>
            <h2>Productos</h2>
          </div>
          <p className="store-front__section-text">
            {totalCount} {totalCount === 1 ? 'producto' : 'productos'} disponibles
            {totalPages > 1 ? ` · Página ${page} de ${totalPages}` : ''}
          </p>
        </div>

        <div className="store-front__catalog-filters">
          <label className="store-front__search">
            Buscar
            <input
              type="search"
              placeholder="Nombre o descripción…"
              value={searchInput}
              onChange={(e) => handleSearchInputChange(e.target.value)}
            />
          </label>
          {categories.length > 0 ? (
            <label className="store-front__category-filter">
              Categoría
              <select value={categoryFilter} onChange={(e) => handleCategoryFilterChange(e.target.value)}>
                <option value="">Todas</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {productsLoading ? (
          <div className="store-front__catalog-loading">
            <LoadingState message="Actualizando productos…" />
          </div>
        ) : products.length === 0 ? (
          <div className="store-front__empty-products">
            <p>
              {searchQuery || categoryFilter
                ? 'No hay productos que coincidan con tu búsqueda.'
                : 'Esta tienda aún no publicó productos.'}
            </p>
          </div>
        ) : (
          <>
            <div className="store-front__product-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  storeSlug={slug || undefined}
                  storeId={legacyStoreId || undefined}
                  catalogPage={page}
                  categoryFilter={categoryFilter}
                  searchQuery={searchQuery}
                />
              ))}
            </div>
            {totalPages > 1 ? (
              <nav className="store-front__pagination" aria-label="Paginación de productos">
                <button
                  type="button"
                  className="store-front__pagination-btn"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1 || productsLoading}
                >
                  ← Anterior
                </button>
                <span className="store-front__pagination-info">
                  Página {page} de {totalPages}
                </span>
                <button
                  type="button"
                  className="store-front__pagination-btn"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages || productsLoading}
                >
                  Siguiente →
                </button>
              </nav>
            ) : null}
          </>
        )}
      </section>

      {hasContact ? (
        <section className="store-front__contact" id="contacto">
          <div className="store-front__contact-inner">
            <p className="store-front__section-overline">Contacto</p>
            <h2>¿Tenés consultas?</h2>
            <ul className="store-front__contact-list">
              {store.contact_email ? (
                <li>
                  <strong>Email:</strong>{' '}
                  <a href={`mailto:${store.contact_email}`}>{store.contact_email}</a>
                </li>
              ) : null}
              {store.phone ? (
                <li>
                  <strong>Teléfono:</strong> {store.phone}
                </li>
              ) : null}
              {store.address ? (
                <li>
                  <strong>Dirección:</strong> {store.address}
                </li>
              ) : null}
            </ul>
          </div>
        </section>
      ) : null}

      <footer className="store-front__footer">
        <p>
          © {new Date().getFullYear()} {store.name}
        </p>
      </footer>
    </main>
  );
}
