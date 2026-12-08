import { createPortal } from 'react-dom';
import { PlusCircle } from '@phosphor-icons/react';

export default function RestockModal({
  open,
  title = 'Update Stock Level',
  showTitleIcon = false,
  productName,
  currentStock = 0,
  reorderPoint = 0,
  quantity,
  onQuantityChange,
  saving = false,
  confirmLabel = 'Update Stock',
  savingLabel = 'Updating...',
  inputLabel = 'Units to Add / Restock',
  backdropClassName = '',
  onClose,
  onConfirm
}) {
  if (!open) return null;

  return createPortal(
    <div
      className={`modal-backdrop active${backdropClassName ? ` ${backdropClassName}` : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose?.();
      }}
    >
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            {showTitleIcon && <PlusCircle size={18} />} {title}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} disabled={saving}>
            &times;
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm?.();
          }}
        >
          <div className="modal-body">
            <p className="stock-info-text">
              <strong>{productName}</strong> — Current Stock: {currentStock} | Reorder Point:{' '}
              {reorderPoint}
            </p>
            <div className="field full-width">
              <label htmlFor="restockModalQty">{inputLabel}</label>
              <input
                id="restockModalQty"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => onQuantityChange(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gradient" disabled={saving}>
              {saving ? savingLabel : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
