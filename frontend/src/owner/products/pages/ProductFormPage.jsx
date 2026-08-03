import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../shared/components/PageHeader';
import { LoadingState } from '../../../shared/components/LoadingState';
import { ErrorAlert } from '../../../shared/components/ErrorAlert';
import { createCategory, deleteCategory, fetchAllCategories } from '../../categories/services/categoryService';
import { ProductForm } from '../components/ProductForm';
import { createProduct, deleteProductImage, fetchProduct, updateProduct } from '../services/productService';

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const cats = await fetchAllCategories();
        if (cancelled) return;
        setCategories(Array.isArray(cats) ? cats : []);
        if (isEdit) {
          const data = await fetchProduct(id);
          if (cancelled) return;
          setProduct(data);
        }
      } catch (e) {
        if (!cancelled) setError(e?.message || 'No se pudo cargar el formulario.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader title={isEdit ? 'Editar producto' : 'Nuevo producto'}>
        <Link to="/owner/products" className="owner-btn owner-btn--secondary">
          Volver
        </Link>
      </PageHeader>

      <ErrorAlert message={error} />

      {!isEdit || product ? (
        <ProductForm
          initial={product}
          productId={isEdit ? id : null}
          categories={categories}
          onCreateCategory={async (name) => {
            const created = await createCategory(name);
            setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
            return created;
          }}
          onDeleteCategory={async (categoryId) => {
            await deleteCategory(categoryId);
            setCategories((prev) => prev.filter((cat) => cat.id !== categoryId));
          }}
          isSubmitting={isSubmitting}
          submitLabel={isEdit ? 'Actualizar' : 'Crear producto'}
          onImagesChange={
            isEdit
              ? async (imageId) => {
                  const updated = await deleteProductImage(id, imageId);
                  setProduct(updated);
                  return updated;
                }
              : undefined
          }
          onSubmit={async (data) => {
            setIsSubmitting(true);
            try {
              if (isEdit) await updateProduct(id, data);
              else await createProduct(data);
              navigate('/owner/products');
            } finally {
              setIsSubmitting(false);
            }
          }}
        />
      ) : null}
    </div>
  );
}
