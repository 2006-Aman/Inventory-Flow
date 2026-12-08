import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowsClockwise,
  Check,
  Cube,
  Image as ImageIcon,
  MagnifyingGlass,
  Package,
  PencilSimple,
  Plus,
  Stack,
  Trash,
  Warning
} from '@phosphor-icons/react';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import MainLayout from '../components/MainLayout.jsx';
import Pagination from '../components/Pagination.jsx';
import { TablePageSkeleton } from '../components/SkeletonLoaders.jsx';
import { resolveAssetUrl } from '../api/apiClient.js';
import { deleteProduct, updateProduct } from '../api/productApi.js';
import { useData } from '../context/DataContext.jsx';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/helpers.js';
import {
  buildProductPayload,
  getEntityId,
  getProductLeadTime,
  getProductPrice,
  getProductStock,
  validateProductImage
} from '../utils/inventoryHelpers.js';
import { calculateStockStatus } from '../utils/reorderPoint.js';
import '../styles/inventory.css';

const ITEMS_PER_PAGE = 10;

function getStatusClass(status) {
  switch (status) {
    case 'In Stock':
      return 'status-in-stock';
    case 'Low Stock':
      return 'status-low-stock';
    case 'Reorder':
    case 'Reorder Now':
    case 'Out of Stock':
    case 'Critical':
      return 'status-reorder';
    default:
      return 'status-unknown';
  }
}

function matchesStatusFilter(productStatus, filterValue) {
  if (!filterValue) return true;
  if (filterValue === 'Reorder') {
    return ['Reorder', 'Reorder Now', 'Out of Stock', 'Critical'].includes(productStatus);
  }
  return productStatus === filterValue;
}

export default function InventoryPage() {
  const [searchParams] = useSearchParams();
  const {
    products,
    categories: apiCategories,
    productsLoaded,
    refreshProducts,
    refreshCategories,
    refreshAll
  } = useData();
  const loading = !productsLoaded;

  const [banner, setBanner] = useState({ text: '', type: '' });
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Edit modal state
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editImageFile, setEditImageFile] = useState(null);
  const [editImagePreview, setEditImagePreview] = useState('');
  const [editMsg, setEditMsg] = useState({ text: '', type: '' });
  const [editSaving, setEditSaving] = useState(false);
  const previewBlobRef = useRef(null);

  // Stock modal state
  const [stockProduct, setStockProduct] = useState(null);
  const [newStockQty, setNewStockQty] = useState(0);
  const [stockMsg, setStockMsg] = useState({ text: '', type: '' });
  const [stockSaving, setStockSaving] = useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteStatus, setDeleteStatus] = useState('idle');
  const [deleteError, setDeleteError] = useState('');

  const revokePreviewBlob = () => {
    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current);
      previewBlobRef.current = null;
    }
  };

  useEffect(() => revokePreviewBlob, []);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setSearch(q);
      setCurrentPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    refreshProducts();
    refreshCategories();
  }, [refreshProducts, refreshCategories]);

  const categories = useMemo(() => {
    const set = new Set([
      ...apiCategories.map((c) => c.name).filter(Boolean),
      ...products.map((p) => p.category).filter(Boolean)
    ]);
    return [...set].sort();
  }, [apiCategories, products]);

  const suppliers = useMemo(
    () => [...new Set(products.map((p) => p.supplier).filter(Boolean))].sort(),
    [products]
  );

  const summary = useMemo(() => {
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + getProductStock(p), 0);
    const lowStock = products.filter((p) => p.status === 'Low Stock').length;
    const reorder = products.filter((p) =>
      ['Reorder', 'Reorder Now', 'Out of Stock', 'Critical'].includes(p.status)
    ).length;
    return { totalProducts, totalStock, lowStock, reorder };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || p.category === categoryFilter;
      const matchesSupplier = !supplierFilter || p.supplier === supplierFilter;
      const matchesStatus = matchesStatusFilter(p.status, statusFilter);
      return matchesSearch && matchesCategory && matchesSupplier && matchesStatus;
    });
  }, [products, search, categoryFilter, supplierFilter, statusFilter]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1;
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const flashBanner = (text, type = 'success') => {
    setBanner({ text, type });
    setTimeout(() => setBanner({ text: '', type: '' }), 3000);
  };

  const openEditModal = (product) => {
    revokePreviewBlob();
    setEditingProduct(product);
    setEditForm({
      name: product.name || '',
      sku: product.sku || '',
      barcode: product.barcode || '',
      category: product.category || '',
      supplier: product.supplier || '',
      costPrice: product.costPrice ?? 0,
      sellingPrice: getProductPrice(product),
      stock: getProductStock(product),
      safetyStock: product.safetyStock ?? 0,
      leadTime: getProductLeadTime(product, 7),
      description: product.description || ''
    });
    setEditImageFile(null);
    setEditImagePreview(resolveAssetUrl(product.imageUrl));
    setEditMsg({ text: '', type: '' });
  };

  const closeEditModal = () => {
    revokePreviewBlob();
    setEditingProduct(null);
    setEditImageFile(null);
    setEditImagePreview('');
    setEditMsg({ text: '', type: '' });
  };

  const handleEditImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateProductImage(file);
    if (!validation.valid) {
      setEditMsg({ text: validation.error, type: 'error' });
      return;
    }
    revokePreviewBlob();
    const blobUrl = URL.createObjectURL(file);
    previewBlobRef.current = blobUrl;
    setEditImageFile(file);
    setEditImagePreview(blobUrl);
    setEditMsg({ text: '', type: '' });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    const productId = getEntityId(editingProduct);

    try {
      setEditSaving(true);
      setEditMsg({ text: 'Saving changes...', type: 'loading' });

      const cleanName = (editForm.name || '').trim();
      const cleanSku = (editForm.sku || '').trim();
      const cleanCategory = (editForm.category || '').trim();
      const costPrice = Number(editForm.costPrice || 0);
      const sellingPrice = Number(editForm.sellingPrice || 0);
      const stock = Number(editForm.stock || 0);
      const safetyStock = Number(editForm.safetyStock || 0);
      const leadTime = Number(editForm.leadTime || 7);

      if (!cleanName) throw new Error('Product name is required.');
      if (!cleanSku) throw new Error('SKU is required.');
      if (!cleanCategory) throw new Error('Category is required.');
      if (sellingPrice < costPrice) {
        throw new Error('Selling price cannot be lower than cost price.');
      }

      const duplicateSKU = products.some(
        (p) => getEntityId(p) !== productId && p.sku?.toLowerCase() === cleanSku.toLowerCase()
      );
      if (duplicateSKU) throw new Error('A product with this SKU already exists.');

      const payload = buildProductPayload(
        {
          name: cleanName,
          sku: cleanSku,
          barcode: (editForm.barcode || '').trim(),
          category: cleanCategory,
          supplier: (editForm.supplier || '').trim() || 'Global Supplier',
          costPrice,
          sellingPrice,
          stock,
          minimumStock: editingProduct.minimumStock ?? 5,
          safetyStock,
          leadTime,
          averageDailyDemand: editingProduct.averageDailyDemand ?? 0,
          description: (editForm.description || '').trim()
        },
        editImageFile
      );

      await updateProduct(productId, payload);
      await refreshAll(true);

      setEditMsg({ text: 'Product updated successfully!', type: 'success' });
      setTimeout(() => {
        closeEditModal();
        flashBanner('Product updated successfully.', 'success');
      }, 650);
    } catch (err) {
      setEditMsg({ text: err.message || 'Unable to update product.', type: 'error' });
    } finally {
      setEditSaving(false);
    }
  };

  const openStockModal = (product) => {
    setStockProduct(product);
    setNewStockQty(getProductStock(product));
    setStockMsg({ text: '', type: '' });
  };

  const closeStockModal = () => {
    setStockProduct(null);
    setStockMsg({ text: '', type: '' });
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    if (!stockProduct) return;

    const productId = getEntityId(stockProduct);
    try {
      setStockSaving(true);
      setStockMsg({ text: 'Updating stock...', type: 'loading' });

      const parsedStock = Number(newStockQty);
      if (!Number.isFinite(parsedStock) || parsedStock < 0) {
        throw new Error('Stock quantity must be 0 or greater.');
      }

      await updateProduct(productId, {
        currentStock: parsedStock,
        stock: parsedStock,
        status: calculateStockStatus(
          parsedStock,
          stockProduct.minimumStock ?? 5,
          stockProduct.reorderPoint ?? 0
        ),
        updatedAt: formatDateTime(new Date())
      });

      await refreshAll(true);

      setStockMsg({ text: 'Stock updated successfully!', type: 'success' });
      setTimeout(() => {
        closeStockModal();
        flashBanner('Stock level updated successfully.', 'success');
      }, 650);
    } catch (err) {
      setStockMsg({ text: err.message || 'Unable to update stock.', type: 'error' });
    } finally {
      setStockSaving(false);
    }
  };

  const handleDelete = (product) => {
    setDeleteTarget(product);
    setDeleteStatus('idle');
    setDeleteError('');
  };

  const closeDeleteModal = () => {
    if (deleteStatus === 'loading') return;
    setDeleteTarget(null);
    setDeleteStatus('idle');
    setDeleteError('');
  };

  const confirmDeleteProduct = async () => {
    const productId = getEntityId(deleteTarget);
    if (!productId) return;

    try {
      setDeleteStatus('loading');
      setDeleteError('');
      await deleteProduct(productId);
      await refreshAll(true);
      setDeleteStatus('success');
      setTimeout(() => {
        setDeleteTarget(null);
        setDeleteStatus('idle');
        flashBanner('Product deleted successfully.', 'success');
      }, 900);
    } catch (err) {
      setDeleteStatus('error');
      setDeleteError(err.message || 'Unable to delete product.');
    }
  };

  return (
    <MainLayout title="Inventory">
      <div className="inventory-page">
        <div
          className="page-header"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}
        >
          <div>
            <p>Manage and monitor your products and stock.</p>
          </div>
          <Link to="/add-product" className="btn btn-primary" style={{ gap: 8 }}>
            <Plus size={16} /> Add Product
          </Link>
        </div>

        {loading && products.length === 0 ? (
          <TablePageSkeleton kpis={4} rows={6} />
        ) : (
          <>
            <section className="inventory-summary">
              <div className="summary-card card-blue">
                <div className="card-head">
                  <span className="summary-label">Total Products</span>
                  <div className="card-icon-badge blue">
                    <Package size={20} />
                  </div>
                </div>
                <strong className="summary-value">{summary.totalProducts}</strong>
              </div>

              <div className="summary-card card-green">
                <div className="card-head">
                  <span className="summary-label">Total Stock</span>
                  <div className="card-icon-badge green">
                    <Stack size={20} />
                  </div>
                </div>
                <strong className="summary-value">{formatNumber(summary.totalStock)}</strong>
              </div>

              <div className="summary-card card-amber">
                <div className="card-head">
                  <span className="summary-label">Low Stock</span>
                  <div className="card-icon-badge amber">
                    <Warning size={20} />
                  </div>
                </div>
                <strong className="summary-value">{summary.lowStock}</strong>
              </div>

              <div className="summary-card card-red">
                <div className="card-head">
                  <span className="summary-label">Reorder Required</span>
                  <div className="card-icon-badge red">
                    <ArrowsClockwise size={20} />
                  </div>
                </div>
                <strong className="summary-value">{summary.reorder}</strong>
              </div>
            </section>

            <section className="inventory-toolbar">
              <div className="search-box">
                <MagnifyingGlass size={16} className="search-icon" />
                <input
                  type="search"
                  id="searchInput"
                  placeholder="Search product name, SKU, or barcode..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="filter-box">
                <div className="filter-group">
                  <label htmlFor="categoryFilter">CATEGORY</label>
                  <select
                    id="categoryFilter"
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="supplierFilter">SUPPLIER</label>
                  <select
                    id="supplierFilter"
                    value={supplierFilter}
                    onChange={(e) => {
                      setSupplierFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="">All Suppliers</option>
                    {suppliers.map((sup) => (
                      <option key={sup} value={sup}>
                        {sup}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-group">
                  <label htmlFor="statusFilter">STATUS</label>
                  <select
                    id="statusFilter"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="">All Status</option>
                    <option value="In Stock">In Stock</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Reorder">Reorder</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                </div>
              </div>
            </section>

            {banner.text && <div className={`inventory-message ${banner.type}`}>{banner.text}</div>}

            <section className="table-card">
              <div className="table-wrapper">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>CATEGORY</th>
                      <th>SUPPLIER</th>
                      <th>COST</th>
                      <th>SELLING</th>
                      <th>STOCK</th>
                      <th>REORDER PT</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedProducts.map((product) => {
                      const id = getEntityId(product);
                      const status = product.status || 'Unknown';
                      const statusClass = getStatusClass(status);
                      const metaText = [product.sku, product.barcode].filter(Boolean).join(' • ');
                      const thumbUrl = resolveAssetUrl(product.imageUrl);

                      return (
                        <tr key={id}>
                          <td>
                            <div className="product-cell-row">
                              <div className="product-thumb-box">
                                {thumbUrl ? <img src={thumbUrl} alt={product.name} /> : <Package size={18} />}
                              </div>
                              <div className="product-cell">
                                <span className="product-name">{product.name || 'Unnamed Product'}</span>
                                <span className="product-meta">{metaText || '-'}</span>
                              </div>
                            </div>
                          </td>
                          <td>{product.category || '-'}</td>
                          <td>{product.supplier || '-'}</td>
                          <td className="cost-value">{formatCurrency(product.costPrice)}</td>
                          <td className="selling-value">{formatCurrency(getProductPrice(product))}</td>
                          <td className="stock-value">{formatNumber(getProductStock(product))}</td>
                          <td className="reorder-value">{formatNumber(product.reorderPoint)}</td>
                          <td>
                            <span className={`status-badge ${statusClass}`}>{status}</span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                type="button"
                                className="action-btn edit"
                                title="Edit Product"
                                onClick={() => openEditModal(product)}
                              >
                                <PencilSimple size={15} />
                              </button>
                              <button
                                type="button"
                                className="action-btn reorder"
                                title="Update Stock Level"
                                onClick={() => openStockModal(product)}
                              >
                                <Cube size={15} />
                              </button>
                              <button
                                type="button"
                                className="action-btn delete"
                                title="Delete Product"
                                onClick={() => handleDelete(product)}
                              >
                                <Trash size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {!loading && filteredProducts.length === 0 && (
                <div className="empty-state visible">
                  <div className="empty-icon">📦</div>
                  <h3>No Products Found</h3>
                  <p>Add your first product or adjust your filters to see matching items.</p>
                  <Link to="/add-product" className="btn btn-primary">
                    Add Product
                  </Link>
                </div>
              )}

              <Pagination
                totalItems={filteredProducts.length}
                itemLabel="product(s)"
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                footerClassName="table-card-footer"
                countClassName="product-count-text"
                controlsClassName="pagination-container"
                prevLabel="‹"
                nextLabel="›"
                hidePagesWhenEmpty
              />
            </section>
          </>
        )}

        {/* Edit Product Modal */}
        {editingProduct &&
          createPortal(
            <div
              className="modal-backdrop active"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeEditModal();
              }}
            >
              <div className="modal">
                <div className="modal-head">
                  <h3>Edit Product</h3>
                  <button type="button" className="modal-close" onClick={closeEditModal}>
                    &times;
                  </button>
                </div>
                <form
                  onSubmit={handleSaveEdit}
                  style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}
                >
                  <div className="modal-body">
                    <datalist id="edit-category-list">
                      {categories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>

                    {editMsg.text && (
                      <div className={`inventory-message ${editMsg.type}`} style={{ marginBottom: 4 }}>
                        {editMsg.text}
                      </div>
                    )}

                    <div className="form-grid2">
                      <div className="field full-width">
                        <label>Product Name</label>
                        <input
                          type="text"
                          value={editForm.name || ''}
                          onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>SKU</label>
                        <input
                          type="text"
                          value={editForm.sku || ''}
                          onChange={(e) => setEditForm((f) => ({ ...f, sku: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Barcode</label>
                        <input
                          type="text"
                          value={editForm.barcode || ''}
                          onChange={(e) => setEditForm((f) => ({ ...f, barcode: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Category</label>
                        <input
                          type="text"
                          list="edit-category-list"
                          value={editForm.category || ''}
                          onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Supplier</label>
                        <input
                          type="text"
                          value={editForm.supplier || ''}
                          onChange={(e) => setEditForm((f) => ({ ...f, supplier: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Cost Price (₹)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editForm.costPrice ?? 0}
                          onChange={(e) => setEditForm((f) => ({ ...f, costPrice: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Selling Price (₹)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editForm.sellingPrice ?? 0}
                          onChange={(e) => setEditForm((f) => ({ ...f, sellingPrice: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Stock Quantity</label>
                        <input
                          type="number"
                          min="0"
                          value={editForm.stock ?? 0}
                          onChange={(e) => setEditForm((f) => ({ ...f, stock: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>Safety Stock Buffer</label>
                        <input
                          type="number"
                          min="0"
                          value={editForm.safetyStock ?? 0}
                          onChange={(e) => setEditForm((f) => ({ ...f, safetyStock: e.target.value }))}
                        />
                      </div>
                      <div className="field full-width">
                        <label>Supplier Lead Time (Days)</label>
                        <input
                          type="number"
                          min="1"
                          value={editForm.leadTime ?? 7}
                          onChange={(e) => setEditForm((f) => ({ ...f, leadTime: e.target.value }))}
                        />
                      </div>
                      <div className="field full-width">
                        <label>Product Image (Optional Upload)</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div className="product-thumb-box" style={{ width: 44, height: 44 }}>
                            {editImagePreview ? (
                              <img src={editImagePreview} alt="Preview" />
                            ) : (
                              <ImageIcon size={18} />
                            )}
                          </div>
                          <input type="file" accept=".jpg,.jpeg,.png,.webp,image/*" onChange={handleEditImageChange} />
                        </div>
                      </div>
                      <div className="field full-width">
                        <label>Description</label>
                        <textarea
                          rows="3"
                          value={editForm.description || ''}
                          onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="modal-foot">
                    <button type="button" className="btn btn-outline" onClick={closeEditModal}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-gradient" disabled={editSaving}>
                      <Check size={16} /> {editSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        {/* Update Stock Level Modal */}
        {stockProduct &&
          createPortal(
            <div
              className="modal-backdrop active"
              id="stock-modal"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeStockModal();
              }}
            >
              <div className="modal modal-sm">
                <div className="modal-head">
                  <h3>Update Stock Level</h3>
                  <button type="button" className="modal-close" onClick={closeStockModal}>
                    &times;
                  </button>
                </div>
                <form onSubmit={handleSaveStock}>
                  <div className="modal-body">
                    {stockMsg.text && (
                      <div className={`inventory-message ${stockMsg.type}`} style={{ marginBottom: 4 }}>
                        {stockMsg.text}
                      </div>
                    )}

                    <p className="stock-info-text">
                      {stockProduct.name || 'Product'} - currently {getProductStock(stockProduct)} in stock
                      (reorder point {stockProduct.reorderPoint ?? 0})
                    </p>

                    <div className="field full-width">
                      <label>NEW STOCK QUANTITY</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={newStockQty}
                        onChange={(e) => setNewStockQty(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="modal-foot">
                    <button type="button" className="btn btn-outline" onClick={closeStockModal}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-gradient" disabled={stockSaving}>
                      <Check size={16} /> {stockSaving ? 'Updating...' : 'Update Stock'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        <ConfirmDeleteModal
          open={Boolean(deleteTarget)}
          title="Delete Product"
          itemName={deleteTarget?.name || ''}
          itemImage={deleteTarget?.imageUrl || deleteTarget?.image || ''}
          description="This will permanently remove the product from your inventory catalog."
          status={deleteStatus}
          errorMessage={deleteError}
          successMessage="Product deleted!"
          onCancel={closeDeleteModal}
          onConfirm={confirmDeleteProduct}
        />
      </div>
    </MainLayout>
  );
}
