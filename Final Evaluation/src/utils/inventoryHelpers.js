import { formatDateTime } from './helpers.js';
import { calculateReorderPoint, calculateStockStatus } from './reorderPoint.js';

export function getEntityId(item) {
  if (!item) return '';
  return String(item.id || item._id || '');
}

export function getProductStock(product) {
  return Number(product?.currentStock ?? product?.stock ?? 0);
}

export function getProductPrice(product) {
  return Number(product?.sellingPrice ?? product?.price ?? 0);
}

export function getProductLeadTime(product, fallback = 7) {
  return Number(product?.leadTimeDays ?? product?.leadTime ?? fallback);
}

export function getProductRop(product) {
  return Number(product?.reorderPoint || product?.minimumStock || 10);
}

export function buildProductMap(products = []) {
  const map = new Map();
  if (!Array.isArray(products)) return map;
  products.forEach((product) => {
    const id = getEntityId(product);
    if (id) map.set(id, product);
  });
  return map;
}

export function getSaleProductId(sale) {
  if (!sale?.productId) return '';
  if (typeof sale.productId === 'object') {
    return String(sale.productId._id || sale.productId.id || '');
  }
  return String(sale.productId);
}

export function getSaleRevenue(sale, productMap) {
  if (!sale) return 0;
  const rawTotal = Number(sale.totalAmount ?? sale.total);
  if (Number.isFinite(rawTotal) && rawTotal > 0) return rawTotal;

  const prod = productMap?.get(getSaleProductId(sale));
  const price = Number(sale.sellingPrice ?? sale.price ?? getProductPrice(prod));
  return Number(sale.quantity || 0) * price;
}

export function getSaleProfit(sale, productMap) {
  if (!sale) return 0;
  if (sale.profit !== undefined && sale.profit !== null && Number.isFinite(Number(sale.profit))) {
    return Number(sale.profit);
  }

  const prod = productMap?.get(getSaleProductId(sale));
  const sellPrice = Number(sale.sellingPrice ?? sale.price ?? getProductPrice(prod));
  const costPrice = Number(sale.costPrice ?? prod?.costPrice ?? 0);
  return Number(sale.quantity || 0) * (sellPrice - costPrice);
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function validateProductImage(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { valid: false, error: 'Only JPG, PNG, and WebP images are supported.' };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, error: 'Image file size must be 5MB or less.' };
  }
  return { valid: true, error: '' };
}

/**
 * Builds either a FormData payload (when uploading a product image via Multer)
 * or a plain JSON payload for createProduct / updateProduct.
 */
export function buildProductPayload(fields, imageFile = null) {
  const {
    name,
    sku,
    barcode = '',
    category,
    supplier = 'Global Supplier',
    costPrice = 0,
    sellingPrice = 0,
    stock = 0,
    minimumStock = 5,
    safetyStock = 0,
    leadTime = 7,
    averageDailyDemand = 0,
    description = ''
  } = fields;

  const reorderPoint = calculateReorderPoint(leadTime, averageDailyDemand, safetyStock);
  const status = calculateStockStatus(stock, minimumStock, reorderPoint);

  if (imageFile) {
    const fd = new FormData();
    fd.append('name', name);
    fd.append('sku', sku);
    fd.append('barcode', barcode);
    fd.append('category', category);
    fd.append('supplier', supplier);
    fd.append('costPrice', String(costPrice));
    fd.append('price', String(sellingPrice));
    fd.append('sellingPrice', String(sellingPrice));
    fd.append('currentStock', String(stock));
    fd.append('stock', String(stock));
    fd.append('minimumStock', String(minimumStock));
    fd.append('safetyStock', String(safetyStock));
    fd.append('leadTimeDays', String(leadTime));
    fd.append('leadTime', String(leadTime));
    fd.append('reorderPoint', String(reorderPoint));
    fd.append('description', description);
    fd.append('image', imageFile);
    return fd;
  }

  return {
    name,
    sku,
    barcode,
    category,
    supplier,
    costPrice,
    price: sellingPrice,
    sellingPrice,
    currentStock: stock,
    stock,
    minimumStock,
    safetyStock,
    leadTimeDays: leadTime,
    leadTime,
    averageDailyDemand,
    forecastDemand: Math.round(averageDailyDemand * 7),
    reorderPoint,
    status,
    description,
    updatedAt: formatDateTime(new Date())
  };
}
