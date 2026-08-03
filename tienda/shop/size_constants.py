SIZE_TYPE_TOP = 'top'
SIZE_TYPE_BOTTOM = 'bottom'
SIZE_TYPE_FOOTWEAR = 'footwear'
SIZE_TYPE_ONE_SIZE = 'one_size'

SIZE_TYPE_CHOICES = [
    (SIZE_TYPE_TOP, 'Remeras / tops / camperas'),
    (SIZE_TYPE_BOTTOM, 'Pantalones / jean'),
    (SIZE_TYPE_FOOTWEAR, 'Calzado'),
    (SIZE_TYPE_ONE_SIZE, 'Talle único'),
]

SIZE_PRESETS = {
    SIZE_TYPE_TOP: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    SIZE_TYPE_BOTTOM: ['36', '38', '40', '42', '44', '46', '48'],
    SIZE_TYPE_FOOTWEAR: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'],
    SIZE_TYPE_ONE_SIZE: ['Único'],
}

SIZE_TYPE_LABELS = dict(SIZE_TYPE_CHOICES)
