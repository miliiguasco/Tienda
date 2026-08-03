import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cartLineKey, getSizeStock } from '../../shared/constants/sizePresets';
import { clearCartStorage, loadCart, saveCart } from './cartStorage';

const CartContext = createContext(null);

function normalizeProduct(product, sizeLabel = '') {
  const imageUrl =
    (Array.isArray(product.image_urls) && product.image_urls[0]) ||
    product.image_url ||
    null;
  const label = sizeLabel || (product.sizes?.length === 1 ? product.sizes[0].label : '');
  const stock = getSizeStock(product, label);
  return {
    lineKey: cartLineKey(product.id, label),
    productId: product.id,
    sizeLabel: label,
    name: product.name,
    price: Number(product.price),
    stock,
    imageUrl,
  };
}

export function StoreCartProvider({ storeKey, children }) {
  const [items, setItems] = useState(() => loadCart(storeKey));

  useEffect(() => {
    setItems(loadCart(storeKey));
  }, [storeKey]);

  useEffect(() => {
    saveCart(storeKey, items);
  }, [storeKey, items]);

  const addItem = useCallback((product, quantity = 1, sizeLabel = '') => {
    const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
    const label = sizeLabel || (hasSizes && product.sizes.length === 1 ? product.sizes[0].label : '');
    if (hasSizes && !label) {
      return { ok: false, message: 'Seleccioná un talle.' };
    }
    const base = normalizeProduct(product, label);
    const qty = Math.max(1, Math.min(quantity, base.stock || quantity));
    if (!base.stock || base.stock <= 0) return { ok: false, message: 'Producto sin stock en ese talle.' };

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.lineKey === base.lineKey);
      if (idx === -1) {
        return [...prev, { ...base, quantity: qty }];
      }
      const next = [...prev];
      const newQty = Math.min(next[idx].quantity + qty, base.stock);
      next[idx] = { ...next[idx], ...base, quantity: newQty };
      return next;
    });
    return { ok: true };
  }, []);

  const setQuantity = useCallback((lineKey, quantity) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.lineKey === lineKey);
      if (idx === -1) return prev;
      const item = prev[idx];
      const qty = Math.max(0, Math.min(quantity, item.stock));
      if (qty === 0) return prev.filter((i) => i.lineKey !== lineKey);
      const next = [...prev];
      next[idx] = { ...item, quantity: qty };
      return next;
    });
  }, []);

  const removeItem = useCallback((lineKey) => {
    setItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    clearCartStorage(storeKey);
  }, [storeKey]);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
    }),
    [items, itemCount, subtotal, addItem, setQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe usarse dentro de StoreCartProvider');
  }
  return ctx;
}
