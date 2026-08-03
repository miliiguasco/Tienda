export function Pagination({
  page,
  totalPages,
  totalCount,
  itemLabel = 'resultados',
  loading = false,
  onPageChange,
  className = 'owner-pagination',
}) {
  if (totalPages <= 1) return null;

  return (
    <nav className={className} aria-label="Paginación">
      <button
        type="button"
        className="owner-pagination__btn"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1 || loading}
      >
        ← Anterior
      </button>
      <span className="owner-pagination__info">
        Página {page} de {totalPages}
        {totalCount != null ? ` · ${totalCount} ${itemLabel}` : ''}
      </span>
      <button
        type="button"
        className="owner-pagination__btn"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages || loading}
      >
        Siguiente →
      </button>
    </nav>
  );
}
