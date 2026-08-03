import { useState } from 'react';
import { useCart } from '../cart/CartContext';
import { getSizeStock } from '../../shared/constants/sizePresets';

export function AddToCartButton({
  product,
  selectedSize = '',
  quantity = 1,
  className = 'store-front__cta',
  children,
}) {
  const { addItem } = useCart();
  const [feedback, setFeedback] = useState('');

  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const sizeLabel = selectedSize || (hasSizes && product.sizes.length === 1 ? product.sizes[0].label : '');
  const stock = getSizeStock(product, sizeLabel);
  const needsSize = hasSizes && product.sizes.length > 1 && !sizeLabel;
  const outOfStock = !needsSize && (!stock || stock <= 0);

  function handleClick() {
    const result = addItem(product, quantity, sizeLabel);
    if (result.ok) {
      setFeedback('Agregado ✓');
      window.setTimeout(() => setFeedback(''), 2000);
    } else if (result.message) {
      setFeedback(result.message);
      window.setTimeout(() => setFeedback(''), 2500);
    }
  }

  let label = children || (outOfStock ? 'Agotado' : 'Agregar al carrito');
  if (needsSize) label = 'Elegí un talle';

  return (
    <button
      type="button"
      className={className}
      disabled={outOfStock || needsSize}
      onClick={handleClick}
    >
      {feedback || label}
    </button>
  );
}
