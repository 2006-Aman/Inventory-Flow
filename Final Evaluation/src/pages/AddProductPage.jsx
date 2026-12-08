import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CaretDown, CaretUp, Image as ImageIcon, UploadSimple, X } from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { resolveAssetUrl } from '../api/apiClient.js';
import { createCategory, getCategories } from '../api/categoryApi.js';
import { createProduct, getProductById, getProducts, updateProduct } from '../api/productApi.js';
import { formatDateTime, getCurrencySymbol } from '../utils/helpers.js';
import { calculateReorderPoint, calculateStockStatus } from '../utils/reorderPoint.js';
import '../styles/addProduct.css';

const DEFAULT_CATEGORIES = [
  'Electronics',
  'Groceries',
  'Frozen Foods',
  'Personal Care',
  'Accessories',
  'Office Supplies',
  'Dairy',
  'Beverages',
  'Snacks',
  'Home & Kitchen'
];

function generateCategorySku(categoryName) {
  if (!categoryName || !categoryName.trim()) {
    return 'PRD-0001';
  }
  const cleanCat = categoryName.trim().toUpperCase();
  const prefixMap = {
    ELECTRONICS: 'ELE',
    GROCERIES: 'GROC',
    'FROZEN FOODS': 'FRZ',
    'PERSONAL CARE': 'PCAR',
    ACCESSORIES: 'ACC',
    'OFFICE SUPPLIES': 'OFF',
    DAIRY: 'DAIRY',
    BEVERAGES: 'BEV',
    SNACKS: 'SNA',
    'HOME & KITCHEN': 'HOME'
  };
  const prefix = prefixMap[cleanCat] || cleanCat.replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'PRD';
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${randomNum}`;
}

function generateRandomBarcode() {
  let rand = '876';
  for (let i = 0; i < 10; i++) {
    rand += Math.floor(Math.random() * 10);
  }
  return rand;
}

export default function AddProductPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('id');
  const isEditMode = Boolean(productId);

  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [existingProduct, setExistingProduct] = useState(null);
  const [skuTouched, setSkuTouched] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState(() => generateCategorySku(''));
  const [barcode, setBarcode] = useState(() => generateRandomBarcode());
  const [category, setCategory] = useState('');
  const [supplier, setSupplier] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [stock, setStock] = useState('');
  const [safetyStock, setSafetyStock] = useState('');
  const [leadTime, setLeadTime] = useState('');
  const [description, setDescription] = useState('');
  const [minimumStock, setMinimumStock] = useState(5);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [dragging, setDragging] = useState(false);

  const [message, setMessage] = useState({ text: '', type: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = isEditMode
      ? 'Edit Product | InventoryIQ'
      : 'Add Product | InventoryIQ';

    getCategories()
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          const merged = [...new Set([...cats.map((c) => c.name).filter(Boolean), ...DEFAULT_CATEGORIES])];
          setCategories(merged);
        }
      })
      .catch(() => {});
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode) return;
    let active = true;

    (async () => {
      try {
        setMessage({ text: 'Loading product details...', type: 'loading' });
        const prod = await getProductById(productId);
        if (!active) return;

        if (!prod) {
          setMessage({ text: 'Product not found.', type: 'error' });
          return;
        }

        setExistingProduct(prod);
        setName(prod.name || '');
        setSku(prod.sku || '');
        setBarcode(prod.barcode || generateRandomBarcode());
        setCategory(prod.category || '');
        setSupplier(prod.supplier || '');
        setCostPrice(prod.costPrice ?? '');
        setSellingPrice(prod.sellingPrice ?? prod.price ?? '');
        setStock(prod.stock ?? prod.currentStock ?? '');
        setSafetyStock(prod.safetyStock ?? '');
        setLeadTime(prod.leadTime ?? prod.leadTimeDays ?? '');
        setDescription(prod.description || '');
        setMinimumStock(prod.minimumStock ?? 5);
        setImagePreview(resolveAssetUrl(prod.imageUrl));
        setSkuTouched(true);
        setMessage({ text: '', type: '' });
      } catch (err) {
        if (active) {
          setMessage({ text: err.message || 'Unable to load product details.', type: 'error' });
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isEditMode, productId]);

  const handleCategoryChange = (val) => {
    setCategory(val);
    if (!isEditMode && !skuTouched) {
      setSku(generateCategorySku(val));
    }
  };

  const stepNumberField = (currentValue, setter, step = 1, min = 0) => {
    const base = Number(currentValue || 0);
    const next = Math.max(min, base + step);
    setter(step < 1 ? next.toFixed(2) : String(Math.round(next)));
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowed.includes(file.type)) {
      setMessage({ text: 'Only JPG, PNG, and WebP images are supported.', type: 'error' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'Image file size must be 5MB or less.', type: 'error' });
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setMessage({ text: '', type: '' });
  };

  const previewStats = useMemo(() => {
    const costNum = Number(costPrice || 0);
    const sellNum = Number(sellingPrice || 0);
    const stockNum = Number(stock || 0);
    const safetyNum = Number(safetyStock || 0);
    const leadNum = Number(leadTime || 0);

    const unitProfit = sellNum > 0 ? sellNum - costNum : 0;
    const margin = sellNum > 0 ? (unitProfit / sellNum) * 100 : 0;
    const stockValue = stockNum * costNum;
    const estimatedRop = Math.round(leadNum * 1.5 + safetyNum);

    return { unitProfit, margin, stockValue, estimatedRop };
  }, [costPrice, sellingPrice, stock, safetyStock, leadTime]);

  const currencySym = getCurrencySymbol();

  const validate = () => {
    const cleanName = name.trim();
    const cleanSku = sku.trim();
    const cleanCat = category.trim();
    const costNum = Number(costPrice);
    const sellNum = Number(sellingPrice);
    const stockNum = Number(stock);
    const safetyNum = Number(safetyStock);
    const leadNum = Number(leadTime);

    if (!cleanName) throw new Error('Product name is required.');
    if (!cleanSku) throw new Error('SKU is required.');
    if (!cleanCat) throw new Error('Category is required.');
    if (!Number.isFinite(costNum) || costNum < 0) throw new Error('Cost price must be 0 or greater.');
    if (!Number.isFinite(sellNum) || sellNum < 0) throw new Error('Selling price must be 0 or greater.');
    if (sellNum < costNum) throw new Error('Selling price cannot be lower than cost price.');
    if (!Number.isFinite(stockNum) || stockNum < 0) throw new Error('Stock must be 0 or greater.');
    if (!Number.isInteger(stockNum)) throw new Error('Stock must be a whole number.');
    if (!Number.isFinite(safetyNum) || safetyNum < 0) throw new Error('Safety stock must be 0 or greater.');
    if (!Number.isFinite(leadNum) || leadNum <= 0) throw new Error('Lead time must be greater than 0.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    try {
      setSubmitting(true);
      setMessage({
        text: isEditMode ? 'Updating product...' : 'Saving product...',
        type: 'loading'
      });

      validate();

      const cleanName = name.trim();
      const cleanSku = sku.trim();
      const cleanCat = category.trim();
      const cleanSup = supplier.trim() || 'Global Supplier';
      const costNum = Number(costPrice || 0);
      const sellNum = Number(sellingPrice || 0);
      const stockNum = Number(stock || 0);
      const safetyNum = Number(safetyStock || 0);
      const leadNum = Number(leadTime || 7);

      let existingProducts = [];
      try {
        existingProducts = await getProducts();
      } catch {
        existingProducts = [];
      }

      const duplicateSKU = existingProducts.some(
        (existing) =>
          String(existing.id || existing._id) !== String(productId) &&
          existing.sku?.toLowerCase() === cleanSku.toLowerCase()
      );
      if (duplicateSKU) {
        throw new Error('A product with this SKU already exists.');
      }

      const avgDemand = isEditMode && existingProduct ? existingProduct.averageDailyDemand ?? 0 : 1.5;
      const rop = calculateReorderPoint(leadNum, avgDemand, safetyNum);
      const status = calculateStockStatus(stockNum, minimumStock, rop);

      // Ensure new category exists in categories collection (non-blocking)
      if (!categories.some((c) => c.toLowerCase() === cleanCat.toLowerCase())) {
        createCategory({ name: cleanCat, description: `${cleanCat} items and supplies` }).catch(() => {});
      }

      let payload;
      if (imageFile) {
        const fd = new FormData();
        fd.append('name', cleanName);
        fd.append('sku', cleanSku);
        fd.append('barcode', (barcode || generateRandomBarcode()).trim());
        fd.append('category', cleanCat);
        fd.append('supplier', cleanSup);
        fd.append('costPrice', String(costNum));
        fd.append('price', String(sellNum));
        fd.append('sellingPrice', String(sellNum));
        fd.append('currentStock', String(stockNum));
        fd.append('stock', String(stockNum));
        fd.append('minimumStock', String(minimumStock));
        fd.append('safetyStock', String(safetyNum));
        fd.append('leadTimeDays', String(leadNum));
        fd.append('leadTime', String(leadNum));
        fd.append('reorderPoint', String(rop));
        fd.append('description', description.trim());
        fd.append('image', imageFile);
        payload = fd;
      } else {
        payload = {
          sku: cleanSku,
          barcode: (barcode || generateRandomBarcode()).trim(),
          name: cleanName,
          description: description.trim(),
          category: cleanCat,
          supplier: cleanSup,
          costPrice: costNum,
          price: sellNum,
          sellingPrice: sellNum,
          currentStock: stockNum,
          stock: stockNum,
          minimumStock,
          safetyStock: safetyNum,
          leadTimeDays: leadNum,
          leadTime: leadNum,
          averageDailyDemand: avgDemand,
          forecastDemand: Math.round(avgDemand * 7),
          reorderPoint: rop,
          status,
          updatedAt: formatDateTime(new Date())
        };
      }

      if (isEditMode) {
        await updateProduct(productId, payload);
        window.dispatchEvent(new Event('inventory-updated'));
        setMessage({ text: 'Product updated successfully. Redirecting...', type: 'success' });
      } else {
        await createProduct(payload);
        window.dispatchEvent(new Event('inventory-updated'));
        setMessage({ text: 'Product added successfully. Redirecting...', type: 'success' });
      }

      setTimeout(() => navigate('/inventory'), 900);
    } catch (err) {
      setMessage({
        text: err.message || (isEditMode ? 'Unable to update product.' : 'Unable to add product.'),
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hasValClass = (v) => (String(v ?? '').trim() !== '' ? ' has-value' : '');

  return (
    <MainLayout title={isEditMode ? 'Edit Product' : 'Add Product'}>
      <div className="add-product-page">
        <p className="page-subtext">
          Lead time and safety stock feed straight into the reorder point formula, so fill them in carefully.
        </p>

        {message.text && <div className={`message ${message.type}`}>{message.text}</div>}

        <div className="add-product-grid">
          {/* LEFT FORM CARD */}
          <div className="form-card">
            <h2 className="card-title">{isEditMode ? 'Edit product details' : 'Product details'}</h2>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-grid-2">
                <div className={`form-group${hasValClass(name)}`}>
                  <label htmlFor="productName">Product name</label>
                  <input
                    type="text"
                    id="productName"
                    placeholder="Product name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className={`form-group${hasValClass(sku)}`}>
                  <label htmlFor="sku">SKU</label>
                  <input
                    type="text"
                    id="sku"
                    placeholder="SKU Code"
                    value={sku}
                    onChange={(e) => {
                      setSkuTouched(true);
                      setSku(e.target.value);
                    }}
                    required
                  />
                </div>

                <div className={`form-group${hasValClass(category)}`}>
                  <label htmlFor="category">Category</label>
                  <input
                    type="text"
                    id="category"
                    list="categoryList"
                    placeholder="Category"
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    autoComplete="off"
                    required
                  />
                  <datalist id="categoryList">
                    {categories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div className={`form-group${hasValClass(supplier)}`}>
                  <label htmlFor="supplier">Supplier</label>
                  <input
                    type="text"
                    id="supplier"
                    placeholder="Supplier"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                  />
                </div>

                <div className={`form-group number-group${hasValClass(costPrice)}`}>
                  <label htmlFor="costPrice">Cost price ({currencySym})</label>
                  <input
                    type="number"
                    id="costPrice"
                    min="0"
                    step="0.01"
                    placeholder={`Cost price (${currencySym})`}
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    required
                  />
                  <div className="spin-arrows">
                    <button
                      type="button"
                      className="spin-btn"
                      title="Increase"
                      onClick={() => stepNumberField(costPrice, setCostPrice, 1, 0)}
                    >
                      <CaretUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="spin-btn"
                      title="Decrease"
                      onClick={() => stepNumberField(costPrice, setCostPrice, -1, 0)}
                    >
                      <CaretDown size={13} />
                    </button>
                  </div>
                </div>

                <div className={`form-group number-group${hasValClass(sellingPrice)}`}>
                  <label htmlFor="sellingPrice">Selling price ({currencySym})</label>
                  <input
                    type="number"
                    id="sellingPrice"
                    min="0"
                    step="0.01"
                    placeholder={`Selling price (${currencySym})`}
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    required
                  />
                  <div className="spin-arrows">
                    <button
                      type="button"
                      className="spin-btn"
                      title="Increase"
                      onClick={() => stepNumberField(sellingPrice, setSellingPrice, 1, 0)}
                    >
                      <CaretUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="spin-btn"
                      title="Decrease"
                      onClick={() => stepNumberField(sellingPrice, setSellingPrice, -1, 0)}
                    >
                      <CaretDown size={13} />
                    </button>
                  </div>
                </div>

                <div className={`form-group number-group${hasValClass(stock)}`}>
                  <label htmlFor="stock">Opening stock</label>
                  <input
                    type="number"
                    id="stock"
                    min="0"
                    step="1"
                    placeholder="Opening stock"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                  />
                  <div className="spin-arrows">
                    <button
                      type="button"
                      className="spin-btn"
                      title="Increase"
                      onClick={() => stepNumberField(stock, setStock, 1, 0)}
                    >
                      <CaretUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="spin-btn"
                      title="Decrease"
                      onClick={() => stepNumberField(stock, setStock, -1, 0)}
                    >
                      <CaretDown size={13} />
                    </button>
                  </div>
                </div>

                <div className="form-field-wrapper">
                  <div className={`form-group number-group${hasValClass(safetyStock)}`}>
                    <label htmlFor="safetyStock">Safety stock</label>
                    <input
                      type="number"
                      id="safetyStock"
                      min="0"
                      step="1"
                      placeholder="Safety stock"
                      value={safetyStock}
                      onChange={(e) => setSafetyStock(e.target.value)}
                      required
                    />
                    <div className="spin-arrows">
                      <button
                        type="button"
                        className="spin-btn"
                        title="Increase"
                        onClick={() => stepNumberField(safetyStock, setSafetyStock, 1, 0)}
                      >
                        <CaretUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="spin-btn"
                        title="Decrease"
                        onClick={() => stepNumberField(safetyStock, setSafetyStock, -1, 0)}
                      >
                        <CaretDown size={13} />
                      </button>
                    </div>
                  </div>
                  <span className="hint-text">Buffer kept for demand spikes</span>
                </div>

                <div className="form-field-wrapper full">
                  <div className={`form-group number-group${hasValClass(leadTime)}`}>
                    <label htmlFor="leadTime">Lead time (days)</label>
                    <input
                      type="number"
                      id="leadTime"
                      min="1"
                      step="1"
                      placeholder="Lead time (days)"
                      value={leadTime}
                      onChange={(e) => setLeadTime(e.target.value)}
                      required
                    />
                    <div className="spin-arrows">
                      <button
                        type="button"
                        className="spin-btn"
                        title="Increase"
                        onClick={() => stepNumberField(leadTime, setLeadTime, 1, 1)}
                      >
                        <CaretUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="spin-btn"
                        title="Decrease"
                        onClick={() => stepNumberField(leadTime, setLeadTime, -1, 1)}
                      >
                        <CaretDown size={13} />
                      </button>
                    </div>
                  </div>
                  <span className="hint-text">Supplier delivery window</span>
                </div>

                {/* PRODUCT IMAGE UPLOAD (Multer upload.single('image')) */}
                <div className="product-upload-field">
                  <label className="product-upload-label">Product image (optional, PNG/JPG/WebP up to 5MB)</label>
                  <div
                    className={`product-upload-dropzone${dragging ? ' dragging' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      handleFileSelect(file);
                    }}
                  >
                    <div className="upload-preview-thumb">
                      {imagePreview ? <img src={imagePreview} alt="Product preview" /> : <ImageIcon size={22} />}
                    </div>
                    <div className="upload-meta">
                      <strong>{imageFile ? imageFile.name : imagePreview ? 'Current product image' : 'Click or drop image here'}</strong>
                      <span>
                        {imageFile
                          ? `${(imageFile.size / 1024).toFixed(1)} KB ready for Multer upload`
                          : 'Stored on backend under /uploads/products/'}
                      </span>
                    </div>
                    {imageFile || imagePreview ? (
                      <button
                        type="button"
                        className="btn btn-cancel"
                        style={{ padding: '6px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setImageFile(null);
                          setImagePreview('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        <X size={14} /> Clear
                      </button>
                    ) : (
                      <span
                        className="btn btn-secondary"
                        style={{ padding: '7px 14px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <UploadSimple size={15} /> Browse
                      </span>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleFileSelect(e.target.files?.[0])}
                    />
                  </div>
                </div>

                <div className="form-group full has-value">
                  <label htmlFor="description">Description</label>
                  <textarea
                    id="description"
                    placeholder="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" disabled={submitting} className="btn-save">
                  {submitting
                    ? isEditMode
                      ? 'Updating...'
                      : 'Saving...'
                    : isEditMode
                    ? 'Update product'
                    : 'Save product'}
                </button>
                <button type="button" className="btn-cancel" onClick={() => navigate('/inventory')}>
                  Cancel
                </button>
              </div>
            </form>
          </div>

          {/* RIGHT PREVIEW COLUMN */}
          <div className="preview-column">
            <div className="preview-card">
              <h3>Live preview</h3>

              <div className="preview-banner">
                {imagePreview && (
                  <img src={imagePreview} alt={name || 'Product'} className="preview-banner-img" />
                )}
                <span className="preview-banner-text">{name.trim() || 'Your product name'}</span>
              </div>

              <div className="preview-stats">
                <div className="stat-row">
                  <span className="stat-label">Category</span>
                  <span className="stat-value">{category.trim() || '—'}</span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Supplier</span>
                  <span className="stat-value">{supplier.trim() || 'Unassigned'}</span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Unit profit</span>
                  <span className="stat-value">
                    {currencySym}
                    {previewStats.unitProfit.toFixed(2)}
                  </span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Margin</span>
                  <span className="stat-value">{previewStats.margin.toFixed(1)}%</span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Stock value</span>
                  <span className="stat-value">
                    {currencySym}
                    {previewStats.stockValue.toFixed(2)}
                  </span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Starting ROP estimate</span>
                  <span className="stat-value">{previewStats.estimatedRop} units</span>
                </div>
              </div>
            </div>

            <div className="preview-card">
              <h3>Codes</h3>
              <p className="codes-subtext">Generated from the SKU</p>

              <div className="codes-display">
                <div className="barcode-box">
                  <div className="barcode-lines" />
                  <span className="barcode-text">{sku.trim() || 'PRD-0001'}</span>
                </div>
                <div className="qr-box">
                  <div className="qr-matrix">
                    <div className="qr-cell" />
                    <div />
                    <div className="qr-cell" />
                    <div />
                    <div className="qr-cell" />
                    <div />
                    <div className="qr-cell" />
                    <div />
                    <div className="qr-cell" />
                  </div>
                  <span className="qr-text">{barcode || '8769933320623'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
