export const DEFAULT_SYSTEM_SETTINGS = {
  defaultLeadTime: 7,
  safetyStockBuffer: 5,
  criticalLevelPercent: 20,
  autoReorderToggle: true,
  storeName: 'Inventory Flow Mart',
  currencySymbol: '₹',
  businessEmail: 'admin@inventoryflow.com',
  taxRate: 18,
  lowStockBannerToggle: true,
  emailAlertToggle: true,
  minMarginAlert: 15,
  theme: 'dark'
};

export const EXCHANGE_RATES_FROM_INR = {
  '₹': 1.0,
  '$': 1 / 83.5,
  '€': 1 / 91.0,
  '£': 1 / 106.0
};

export function getSystemSettings() {
  try {
    const stored =
      typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem('system_settings')
        : null;
    return stored ? { ...DEFAULT_SYSTEM_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SYSTEM_SETTINGS;
  } catch {
    return DEFAULT_SYSTEM_SETTINGS;
  }
}

export function saveSystemSettings(settings) {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem('system_settings', JSON.stringify(settings));
  }
}

export function getCurrencySymbol() {
  return getSystemSettings().currencySymbol || '₹';
}

export function getCurrencyRate() {
  const symbol = getCurrencySymbol();
  return EXCHANGE_RATES_FROM_INR[symbol] || 1.0;
}

export function convertCurrency(amountInINR) {
  const num = Number(amountInINR || 0);
  return num * getCurrencyRate();
}

export function formatCurrency(amountInINR) {
  const converted = convertCurrency(amountInINR);
  const symbol = getCurrencySymbol();
  const isForeign = symbol !== '₹';
  return `${symbol}${converted.toLocaleString(isForeign ? 'en-US' : 'en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
}

export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateInput(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDaysUntilStockout(days) {
  if (days === null || days === undefined) return '∞';
  const rounded = Math.max(0, Math.round(Number(days)));
  if (rounded === 0) return 'Immediate restock';
  return `${rounded} ${rounded === 1 ? 'day' : 'days'}`;
}

export function getStoreName() {
  return getSystemSettings().storeName || 'Inventory Flow Mart';
}

export function getTaxRate() {
  const val = Number(getSystemSettings().taxRate);
  return Number.isFinite(val) ? val : 18;
}
