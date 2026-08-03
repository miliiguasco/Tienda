import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/PageHeader';
import { LoadingState } from '../../../shared/components/LoadingState';
import { ErrorAlert } from '../../../shared/components/ErrorAlert';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { Pagination } from '../../../shared/components/Pagination';
import { formatPriceDisplay } from '../../../shared/utils/currency';
import { parsePaginatedResponse } from '../../../shared/utils/pagination';
import { deleteProduct, fetchProducts, PRODUCT_PAGE_SIZE } from '../services/productService';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (pageToLoad = page) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProducts({ page: pageToLoad });
      const parsed = parsePaginatedResponse(data, PRODUCT_PAGE_SIZE);
      setProducts(parsed.results);
      setTotalCount(parsed.totalCount);
      setTotalPages(parsed.totalPages);
      if (pageToLoad > parsed.totalPages && parsed.totalPages > 0) {
        setPage(parsed.totalPages);
      }
    } catch (e) {
      setError(e?.message || 'No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load(page);
  }, [load, page]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
      const nextPage = products.length === 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await load(page);
      }
    } catch (e) {
      setError(e?.message || 'No se pudo eliminar.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Productos">
        <Link to="/owner/products/new" className="owner-btn owner-btn--primary">
          + Nuevo producto
        </Link>
      </PageHeader>

      <ErrorAlert message={error} />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="¿Eliminar producto?"
        message={
          deleteTarget
            ? `“${deleteTarget.name}” se eliminará de forma permanente. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      {loading ? (
        <LoadingState />
      ) : products.length === 0 ? (
        <div className="owner-card owner-empty">
          <p>No hay productos todavía.</p>
          <Link to="/owner/products/new" className="owner-btn owner-btn--primary" style={{ marginTop: 12 }}>
            Crear el primero
          </Link>
        </div>
      ) : (
        <div className="owner-card">
          <table className="owner-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Talles</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.category_name || '—'}</td>
                  <td>{p.size_type_label || '—'}</td>
                  <td>{formatPriceDisplay(p.price)}</td>
                  <td style={{ color: p.stock <= 5 ? '#b91c1c' : undefined }}>{p.stock}</td>
                  <td>
                    <div className="owner-actions">
                      <Link to={`/owner/products/${p.id}/edit`} className="owner-btn owner-btn--secondary">
                        Editar
                      </Link>
                      <button
                        type="button"
                        className="owner-btn owner-btn--danger"
                        onClick={() => setDeleteTarget({ id: p.id, name: p.name })}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalCount={totalCount}
            itemLabel={totalCount === 1 ? 'producto' : 'productos'}
            loading={loading}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
