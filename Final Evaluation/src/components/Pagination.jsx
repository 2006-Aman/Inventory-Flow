export default function Pagination({
  totalItems,
  itemLabel = 'item(s)',
  currentPage,
  totalPages,
  onPageChange,
  footerClassName = 'table-footer',
  countClassName = 'sales-count',
  controlsClassName = 'pagination-controls',
  prevLabel = 'Prev',
  nextLabel = 'Next',
  hidePagesWhenEmpty = false
}) {
  const showButtons = !hidePagesWhenEmpty || totalItems > 0;

  return (
    <div className={footerClassName}>
      <span className={countClassName}>
        {totalItems} {itemLabel}
      </span>

      {showButtons && (
        <div className={controlsClassName}>
          <button
            type="button"
            className="page-btn"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          >
            {prevLabel}
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
            <button
              key={page}
              type="button"
              className={`page-btn${page === currentPage ? ' active' : ''}`}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            className="page-btn"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          >
            {nextLabel}
          </button>
        </div>
      )}
    </div>
  );
}
