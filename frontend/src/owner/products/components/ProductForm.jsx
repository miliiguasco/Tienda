import { useEffect, useState } from 'react';
import { formatPrice, formatPriceInput, parsePrice } from '../../../shared/utils/currency';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { SIZE_TYPES, buildSizeRows } from '../../../shared/constants/sizePresets';

function toFormValues(initial) {
  const sizeType = initial?.size_type || 'one_size';
  const categoryId = initial?.category_id ?? initial?.category?.id;
  return {
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    price: initial?.price != null && initial?.price !== '' ? formatPrice(initial.price) : '',
    category_id: categoryId != null && categoryId !== '' ? String(categoryId) : '',
    size_type: sizeType,
    sizes: buildSizeRows(sizeType, initial?.sizes),
  };
}

export function ProductForm({
  initial,
  productId,
  categories = [],
  onSubmit,
  onCreateCategory,
  onDeleteCategory,
  onImagesChange,
  isSubmitting,
  submitLabel = 'Guardar',
}) {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [existingImages, setExistingImages] = useState(() => initial?.images ?? []);
  const [newImages, setNewImages] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initial) {
      setValues(toFormValues(initial));
      setExistingImages(initial.images ?? []);
      setNewImages([]);
    }
  }, [initial]);

  function handleChange(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  }

  function handleSizeTypeChange(e) {
    const sizeType = e.target.value;
    setValues((v) => ({
      ...v,
      size_type: sizeType,
      sizes: buildSizeRows(sizeType, v.sizes),
    }));
  }

  function handleSizeStockChange(label, stockValue) {
    const digits = String(stockValue).replace(/\D/g, '');
    const stock = digits === '' ? 0 : Math.min(999999, parseInt(digits, 10));
    setValues((v) => ({
      ...v,
      sizes: v.sizes.map((row) => (row.label === label ? { ...row, stock } : row)),
    }));
  }

  function handlePriceChange(e) {
    const digits = e.target.value.replace(/\D/g, '');
    setValues((v) => ({ ...v, price: formatPriceInput(digits) }));
  }

  function handleImagesChange(e) {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setNewImages((prev) => [
      ...prev,
      ...picked.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
    e.target.value = '';
  }

  function removeNewImage(index) {
    setNewImages((prev) => {
      const next = [...prev];
      const removed = next.splice(index, 1)[0];
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      return next;
    });
  }

  async function removeExistingImage(imageId) {
    if (!productId || !onImagesChange) return;
    setError('');
    try {
      const updated = await onImagesChange(imageId);
      setExistingImages(updated?.images ?? []);
    } catch (err) {
      setError(err?.message || 'No se pudo eliminar la imagen.');
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim() || !onCreateCategory) return;
    setCreatingCategory(true);
    setError('');
    try {
      const created = await onCreateCategory(newCategoryName.trim());
      setValues((v) => ({ ...v, category_id: String(created.id) }));
      setNewCategoryName('');
    } catch (err) {
      setError(err?.message || 'No se pudo crear la categoría.');
    } finally {
      setCreatingCategory(false);
    }
  }

  async function confirmDeleteCategory() {
    if (!deleteCategoryTarget || !onDeleteCategory) return;
    setDeletingCategory(true);
    setError('');
    try {
      await onDeleteCategory(deleteCategoryTarget.id);
      setValues((v) =>
        String(v.category_id) === String(deleteCategoryTarget.id) ? { ...v, category_id: '' } : v,
      );
      setDeleteCategoryTarget(null);
    } catch (err) {
      setError(err?.message || 'No se pudo eliminar la categoría.');
    } finally {
      setDeletingCategory(false);
    }
  }

  const totalStock = values.sizes.reduce((sum, row) => sum + (Number(row.stock) || 0), 0);

  return (
    <form
      className="owner-form owner-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setError('');
        if (!values.name.trim()) {
          setError('El nombre es obligatorio.');
          return;
        }
        if (!values.category_id) {
          setError('Seleccioná una categoría.');
          return;
        }
        const price = parsePrice(values.price);
        if (Number.isNaN(price) || price < 0) {
          setError('Ingresá un precio válido (ej: 25.000).');
          return;
        }
        try {
          await onSubmit({
            name: values.name.trim(),
            description: values.description,
            price,
            category_id: Number(values.category_id),
            size_type: values.size_type,
            sizes: values.sizes,
            images: newImages.map((item) => item.file),
          });
        } catch (err) {
          setError(err?.message || 'No se pudo guardar el producto.');
        }
      }}
    >
      {error ? <div className="owner-alert owner-alert--error">{error}</div> : null}

      <ConfirmModal
        open={Boolean(deleteCategoryTarget)}
        title="¿Eliminar categoría?"
        message={
          deleteCategoryTarget
            ? deleteCategoryTarget.products_count > 0
              ? `“${deleteCategoryTarget.name}” se eliminará. ${deleteCategoryTarget.products_count} ${
                  deleteCategoryTarget.products_count === 1 ? 'producto quedará' : 'productos quedarán'
                } sin categoría.`
              : `“${deleteCategoryTarget.name}” se eliminará de forma permanente.`
            : ''
        }
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        danger
        loading={deletingCategory}
        onConfirm={confirmDeleteCategory}
        onCancel={() => !deletingCategory && setDeleteCategoryTarget(null)}
      />

      {categories.length === 0 ? (
        <p className="owner-alert owner-alert--error" style={{ marginBottom: 16 }}>
          Creá al menos una categoría antes de guardar el producto.
        </p>
      ) : null}

      <label>
        Nombre
        <input name="name" value={values.name} onChange={handleChange} required />
      </label>

      <label>
        Descripción
        <textarea name="description" rows={4} value={values.description} onChange={handleChange} />
      </label>

      <label>
        Categoría
        <select name="category_id" value={values.category_id} onChange={handleChange} required>
          <option value="" disabled>
            Elegí una categoría
          </option>
          {categories.map((cat) => (
            <option key={cat.id} value={String(cat.id)}>
              {cat.name}
            </option>
          ))}
        </select>
      </label>

      {onCreateCategory ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 16 }}>
          <label style={{ flex: 1, marginBottom: 0 }}>
            Nueva categoría
            <input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Ej: Remeras, Pantalones…"
            />
          </label>
          <button
            type="button"
            className="owner-btn owner-btn--secondary"
            disabled={creatingCategory || !newCategoryName.trim()}
            onClick={handleCreateCategory}
          >
            {creatingCategory ? 'Creando…' : 'Agregar'}
          </button>
        </div>
      ) : null}

      {onDeleteCategory && categories.length > 0 ? (
        <div className="owner-category-list">
          <p className="owner-category-list__title">Categorías de la tienda</p>
          <ul className="owner-category-list__items">
            {categories.map((cat) => (
              <li key={cat.id} className="owner-category-list__item">
                <span>
                  {cat.name}
                  {cat.products_count > 0 ? (
                    <span className="owner-category-list__count">
                      {cat.products_count} {cat.products_count === 1 ? 'producto' : 'productos'}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  className="owner-btn owner-btn--secondary owner-btn--small"
                  onClick={() => setDeleteCategoryTarget(cat)}
                  disabled={deletingCategory}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <label>
        Precio
        <input
          name="price"
          type="text"
          inputMode="numeric"
          placeholder="Ej: 25.000"
          value={values.price}
          onChange={handlePriceChange}
          required
        />
      </label>

      <label>
        Tipo de talle
        <select name="size_type" value={values.size_type} onChange={handleSizeTypeChange}>
          {SIZE_TYPES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="owner-size-grid">
        <legend>Stock por talle</legend>
        <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: 14 }}>
          Total disponible: <strong>{totalStock}</strong> unidades
        </p>
        <div className="owner-size-grid__rows">
          {values.sizes.map((row) => (
            <label key={row.label} className="owner-size-grid__row">
              <span>{row.label}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0"
                value={row.stock === 0 ? '' : String(row.stock)}
                onChange={(e) => handleSizeStockChange(row.label, e.target.value)}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <label>
        Imágenes del producto
        <input type="file" accept="image/*" multiple onChange={handleImagesChange} />
      </label>
      <p style={{ margin: '0 0 8px', color: '#64748b', fontSize: 14 }}>
        Podés subir varias fotos. Se muestran en la tienda pública.
      </p>

      {(existingImages.length > 0 || newImages.length > 0) && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
            gap: 12,
            marginBottom: 8,
          }}
        >
          {existingImages.map((img) => (
            <div key={`existing-${img.id}`} style={{ position: 'relative' }}>
              <img
                src={img.url}
                alt=""
                style={{
                  width: '100%',
                  aspectRatio: '1',
                  objectFit: 'cover',
                  borderRadius: 8,
                  border: '1px solid #e5e7eb',
                }}
              />
              {productId && onImagesChange ? (
                <button
                  type="button"
                  className="owner-btn owner-btn--secondary"
                  style={{ marginTop: 6, width: '100%', fontSize: 12, padding: '4px 8px' }}
                  onClick={() => removeExistingImage(img.id)}
                >
                  Quitar
                </button>
              ) : null}
            </div>
          ))}
          {newImages.map((item, index) => (
            <div key={`new-${item.preview}`} style={{ position: 'relative' }}>
              <img
                src={item.preview}
                alt=""
                style={{
                  width: '100%',
                  aspectRatio: '1',
                  objectFit: 'cover',
                  borderRadius: 8,
                  border: '1px solid #e5e7eb',
                }}
              />
              <button
                type="button"
                className="owner-btn owner-btn--secondary"
                style={{ marginTop: 6, width: '100%', fontSize: 12, padding: '4px 8px' }}
                onClick={() => removeNewImage(index)}
              >
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="submit"
        className="owner-btn owner-btn--primary"
        disabled={isSubmitting || categories.length === 0 || !values.category_id}
      >
        {isSubmitting ? 'Guardando…' : submitLabel}
      </button>
    </form>
  );
}
