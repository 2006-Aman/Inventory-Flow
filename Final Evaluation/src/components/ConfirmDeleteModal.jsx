import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, CircleNotch, Package, Trash, WarningCircle } from '@phosphor-icons/react';
import { resolveAssetUrl } from '../api/apiClient.js';

export default function ConfirmDeleteModal({
  open,
  title = 'Delete Item',
  itemName = '',
  itemImage = '',
  description = 'This action cannot be undone.',
  status = 'idle', // 'idle' | 'loading' | 'success' | 'error'
  errorMessage = '',
  successMessage = 'Deleted successfully!',
  onCancel,
  onConfirm
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [itemImage, open]);

  if (!open) return null;

  const isBusy = status === 'loading' || status === 'success';
  const resolvedImg = itemImage && !imgFailed ? resolveAssetUrl(itemImage) : '';

  return createPortal(
    <div
      className="modal-backdrop active"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onCancel?.();
      }}
    >
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          {!isBusy && (
            <button type="button" className="modal-close" onClick={onCancel}>
              &times;
            </button>
          )}
        </div>

        <div className="modal-body">
          {status === 'loading' && (
            <div className="delete-modal-status">
              <div className="delete-status-icon loading">
                <CircleNotch size={42} weight="bold" className="delete-spin" />
              </div>
              <h4>Deleting...</h4>
              <p>Removing {itemName ? `"${itemName}"` : 'item'} from your records.</p>
            </div>
          )}

          {status === 'success' && (
            <div className="delete-modal-status">
              <div className="delete-status-icon success delete-tick-pop">
                <CheckCircle size={52} weight="fill" />
              </div>
              <h4>{successMessage}</h4>
              <p>{itemName ? `"${itemName}" has been removed.` : 'Record removed cleanly.'}</p>
            </div>
          )}

          {(status === 'idle' || status === 'error') && (
            <div className="delete-modal-confirm">
              <div className="delete-product-preview">
                {resolvedImg ? (
                  <img
                    src={resolvedImg}
                    alt={itemName || 'Product'}
                    className="delete-product-img"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <div className="delete-product-fallback">
                    <Package size={32} weight="duotone" />
                  </div>
                )}
              </div>
              <p className="delete-confirm-title">
                Are you sure you want to delete{' '}
                {itemName ? <strong>&ldquo;{itemName}&rdquo;</strong> : 'this item'}?
              </p>
              <p className="delete-confirm-sub">{description}</p>
              {status === 'error' && errorMessage && (
                <div className="delete-error-box">
                  <WarningCircle size={16} /> <span>{errorMessage}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {(status === 'idle' || status === 'error') && (
          <div className="modal-foot">
            <button type="button" className="btn btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger-solid" onClick={onConfirm}>
              <Trash size={16} /> Delete
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
