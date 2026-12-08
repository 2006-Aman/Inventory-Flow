/**
 * Reorder Point & Stock Status calculation helpers.
 * Formula: ROP = (Average Daily Demand * Lead Time) + Safety Stock
 */
export function calculateReorderPoint(leadTime, averageDailyDemand, safetyStock) {
  const lead = Number(leadTime);
  const demand = Number(averageDailyDemand);
  const safety = Number(safetyStock);

  if (!Number.isFinite(lead) || !Number.isFinite(demand) || !Number.isFinite(safety)) {
    return 0;
  }

  if (lead < 0 || demand <= 0) {
    return Math.max(0, Math.round(safety));
  }

  return Math.max(0, Math.round(demand * lead + safety));
}

export function needsReorder(currentStock, reorderPoint) {
  const stock = Number(currentStock);
  const rop = Number(reorderPoint);
  if (!Number.isFinite(stock) || !Number.isFinite(rop)) return false;
  return stock <= rop;
}

export function calculateStockStatus(currentStock, minimumStock, reorderPoint) {
  const stock = Number(currentStock);
  const minimum = Number(minimumStock);
  const rop = Number(reorderPoint);

  if (!Number.isFinite(stock)) return 'Unknown';
  if (stock === 0) return 'Out of Stock';
  if (Number.isFinite(rop) && rop > 0 && stock <= rop) return 'Reorder Now';
  if (Number.isFinite(minimum) && stock <= minimum) return 'Low Stock';
  return 'In Stock';
}
