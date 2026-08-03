export const SIZE_TYPES = [
  { value: 'top', label: 'Remeras / tops / camperas' },
  { value: 'bottom', label: 'Pantalones / jean' },
  { value: 'footwear', label: 'Calzado' },
  { value: 'one_size', label: 'Talle único' },
];

export const SIZE_PRESETS = {
  top: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  bottom: ['36', '38', '40', '42', '44', '46', '48'],
  footwear: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'],
  one_size: ['Único'],
};

export function buildSizeRows(sizeType, existingSizes = []) {
  const labels = SIZE_PRESETS[sizeType] || SIZE_PRESETS.one_size;
  const stockByLabel = Object.fromEntries(
    (existingSizes || []).map((row) => [row.label, Number(row.stock) || 0]),
  );
  return labels.map((label) => ({
    label,
    stock: stockByLabel[label] ?? 0,
  }));
}

export function getSizeStock(product, sizeLabel) {
  if (!product?.sizes?.length) {
    return Number(product?.stock) || 0;
  }
  const row = product.sizes.find((s) => s.label === sizeLabel);
  return row ? Number(row.stock) || 0 : 0;
}

export function cartLineKey(productId, sizeLabel = '') {
  return `${productId}__${sizeLabel || ''}`;
}
