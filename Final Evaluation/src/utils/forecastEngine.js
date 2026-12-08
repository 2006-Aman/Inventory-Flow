import { calculateReorderPoint, calculateStockStatus } from './reorderPoint.js';

export function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getValidSalesDates(sales) {
  if (!Array.isArray(sales)) return [];
  return sales
    .filter((sale) => sale && sale.date)
    .map((sale) => new Date(sale.date))
    .filter((date) => !Number.isNaN(date.getTime()));
}

export function buildObservedDailyDemand(sales) {
  if (!Array.isArray(sales) || !sales.length) return [];

  const dates = getValidSalesDates(sales);
  if (!dates.length) return [];

  const firstDate = new Date(Math.min(...dates.map((d) => d.getTime())));
  const latestDate = new Date(Math.max(...dates.map((d) => d.getTime())));

  const dailyMap = {};
  const current = new Date(firstDate);
  current.setHours(0, 0, 0, 0);

  const end = new Date(latestDate);
  end.setHours(0, 0, 0, 0);

  while (current <= end) {
    dailyMap[formatDateKey(current)] = 0;
    current.setDate(current.getDate() + 1);
  }

  sales.forEach((sale) => {
    if (!sale || !sale.date) return;
    const sDate = new Date(sale.date);
    if (Number.isNaN(sDate.getTime())) return;

    const key = formatDateKey(sDate);
    if (Object.prototype.hasOwnProperty.call(dailyMap, key)) {
      const qty = Number(sale.quantity || 0);
      if (Number.isFinite(qty) && qty > 0) {
        dailyMap[key] += qty;
      }
    }
  });

  return Object.entries(dailyMap)
    .map(([date, quantity]) => ({ date, quantity }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function calculateMean(values) {
  if (!Array.isArray(values) || !values.length) return 0;
  const valid = values.map(Number).filter(Number.isFinite);
  if (!valid.length) return 0;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export function calculateSMA(values) {
  return calculateMean(values);
}

export function calculateEWMA(values, alpha = 0.3) {
  if (!Array.isArray(values) || !values.length) return 0;
  const valid = values.map(Number).filter(Number.isFinite);
  if (!valid.length) return 0;

  let forecast = valid[0];
  for (let i = 1; i < valid.length; i++) {
    forecast = alpha * valid[i] + (1 - alpha) * forecast;
  }
  return Math.max(0, forecast);
}

export function calculateHoltForecast(values, alpha = 0.4, beta = 0.2) {
  if (!Array.isArray(values) || !values.length) return 0;
  const valid = values.map(Number).filter(Number.isFinite);
  if (!valid.length) return 0;
  if (valid.length === 1) return valid[0];

  let level = valid[0];
  let trend = valid[1] - valid[0];

  for (let i = 1; i < valid.length; i++) {
    const actual = valid[i];
    const prevLevel = level;
    level = alpha * actual + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }

  return Math.max(0, level + trend);
}

export function calculateTrendSlope(values) {
  if (!Array.isArray(values) || values.length < 2) return 0;
  const n = values.length;
  const xMean = (n - 1) / 2;
  const yMean = calculateMean(values);

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < n; i++) {
    numerator += (i - xMean) * (values[i] - yMean);
    denominator += Math.pow(i - xMean, 2);
  }

  return denominator === 0 ? 0 : numerator / denominator;
}

export function calculateTSBForecast(values, demandAlpha = 0.3, probabilityAlpha = 0.2) {
  if (!Array.isArray(values) || !values.length) return 0;
  const firstNonZero = values.find((v) => Number(v) > 0);
  if (firstNonZero === undefined) return 0;

  let demandEstimate = Number(firstNonZero);
  let probability = 1;

  for (let i = 0; i < values.length; i++) {
    const actual = Number(values[i]);
    const occurrence = actual > 0 ? 1 : 0;
    probability = probabilityAlpha * occurrence + (1 - probabilityAlpha) * probability;
    if (actual > 0) {
      demandEstimate = demandAlpha * actual + (1 - demandAlpha) * demandEstimate;
    }
  }

  return Math.max(0, demandEstimate * probability);
}

export function calculateZeroDemandRatio(values) {
  if (!Array.isArray(values) || !values.length) return 1;
  return values.filter((v) => Number(v) === 0).length / values.length;
}

export function getNonZeroDemand(values) {
  if (!Array.isArray(values)) return [];
  return values.map(Number).filter((v) => Number.isFinite(v) && v > 0);
}

export function classifyDemandPattern(values) {
  if (!Array.isArray(values) || !values.length) return 'Insufficient Data';

  const zeroRatio = calculateZeroDemandRatio(values);
  const nonZeroValues = getNonZeroDemand(values);

  if (values.length >= 5 && zeroRatio >= 0.35 && nonZeroValues.length >= 2) {
    return 'Intermittent';
  }

  const slope = calculateTrendSlope(values);
  const mean = calculateMean(values);

  if (mean > 0 && values.length >= 4) {
    const relativeSlope = Math.abs(slope) / mean;
    if (relativeSlope >= 0.08) {
      return 'Trending';
    }
  }

  return 'Stable';
}

export function selectForecastModel(pattern) {
  switch (pattern) {
    case 'Intermittent':
      return 'TSB';
    case 'Trending':
      return 'Holt';
    case 'Stable':
      return 'EWMA';
    default:
      return 'None';
  }
}

export function capOutliers(values) {
  if (!Array.isArray(values) || values.length < 5) {
    return [...(values || [])];
  }

  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const deviations = values.map((v) => Math.abs(v - median));
  const sortedDev = [...deviations].sort((a, b) => a - b);
  const mad = sortedDev[Math.floor(sortedDev.length / 2)];

  if (mad === 0) return [...values];
  const upperLimit = median + 6 * mad;
  return values.map((v) => (v > upperLimit ? upperLimit : v));
}

export function calculateForecastConfidence(dataPoints) {
  if (dataPoints >= 30) return 'High';
  if (dataPoints >= 7) return 'Medium';
  return 'Low';
}

export function normalizeSaleProductId(sale) {
  if (!sale || !sale.productId) return '';
  if (typeof sale.productId === 'object') {
    return String(sale.productId._id || sale.productId.id || '');
  }
  return String(sale.productId);
}

export function calculateProductForecast(product, sales = [], forecastDays = 7) {
  const safeSales = Array.isArray(sales) ? sales : [];
  const pid = String(product.id || product._id || '');
  const productSales = safeSales.filter((s) => s && normalizeSaleProductId(s) === pid);

  const currentStock = Number(product.currentStock ?? product.stock ?? 0);
  const minStock = Number(product.minimumStock ?? 0);
  const safetyStock = Number(product.safetyStock ?? 0);
  const leadTime = Number(product.leadTimeDays ?? product.leadTime ?? 7);

  if (!productSales.length) {
    const rop = Number(product.reorderPoint ?? 0);
    const status = calculateStockStatus(currentStock, minStock, rop);
    return {
      productId: pid,
      productName: product.name || 'Unknown Product',
      sku: product.sku || '',
      category: product.category || 'General',
      supplier: product.supplier || 'Global Supplier',
      pattern: 'No Sales Data',
      model: 'None',
      averageDailyDemand: 0,
      forecastDemand: 0,
      forecastDays: Number(forecastDays),
      reorderPoint: rop,
      currentStock,
      minimumStock: minStock,
      safetyStock,
      leadTime,
      daysUntilStockout: null,
      suggestedReorderQuantity: currentStock <= rop ? Math.max(10, rop - currentStock + 10) : 0,
      needsReorder: currentStock === 0 || (rop > 0 && currentStock <= rop),
      status,
      confidence: 'Low',
      dataPoints: 0
    };
  }

  const dailyDemandSeries = buildObservedDailyDemand(productSales);
  const rawDemandValues = dailyDemandSeries.map((d) => Number(d.quantity));
  const dataPointsCount = rawDemandValues.length;

  const cleanedValues = capOutliers(rawDemandValues);
  const pattern = classifyDemandPattern(cleanedValues);
  const model = selectForecastModel(pattern);

  let avgDailyDemand = 0;
  if (model === 'EWMA') {
    avgDailyDemand = calculateEWMA(cleanedValues, 0.3);
  } else if (model === 'Holt') {
    avgDailyDemand = calculateHoltForecast(cleanedValues, 0.4, 0.2);
  } else if (model === 'TSB') {
    avgDailyDemand = calculateTSBForecast(cleanedValues, 0.3, 0.2);
  } else {
    avgDailyDemand = calculateMean(cleanedValues);
  }

  avgDailyDemand = Number(Math.max(0, avgDailyDemand).toFixed(2));
  const forecastDemand = Number((avgDailyDemand * Number(forecastDays)).toFixed(2));
  const reorderPoint = calculateReorderPoint(leadTime, avgDailyDemand, safetyStock);
  const status = calculateStockStatus(currentStock, minStock, reorderPoint);
  const confidence = calculateForecastConfidence(dataPointsCount);
  const daysUntilStockout = avgDailyDemand > 0 ? Math.floor(currentStock / avgDailyDemand) : null;
  const suggestedReorderQuantity =
    currentStock <= reorderPoint
      ? Math.max(5, Math.ceil(avgDailyDemand * (leadTime + 14) + safetyStock - currentStock))
      : 0;

  return {
    productId: pid,
    productName: product.name || 'Unknown Product',
    sku: product.sku || '',
    category: product.category || 'General',
    supplier: product.supplier || 'Global Supplier',
    pattern,
    model,
    averageDailyDemand: avgDailyDemand,
    forecastDemand,
    forecastDays: Number(forecastDays),
    reorderPoint,
    currentStock,
    minimumStock: minStock,
    safetyStock,
    leadTime,
    daysUntilStockout,
    suggestedReorderQuantity,
    needsReorder: currentStock === 0 || (reorderPoint > 0 && currentStock <= reorderPoint),
    status,
    confidence,
    dataPoints: dataPointsCount
  };
}

export function calculateAllProductForecasts(products = [], sales = [], forecastDays = 7) {
  if (!Array.isArray(products)) return [];
  return products.map((product) => calculateProductForecast(product, sales, forecastDays));
}
