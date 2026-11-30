const CURRENCY_LOCALES = {
  PEN: 'es-PE',
  USD: 'en-US',
};

export function formatMoney(amount, currency = 'PEN') {
  if (amount === null || amount === undefined || amount === '') return '—';
  const num = Number(amount);
  if (Number.isNaN(num)) return '—';
  return new Intl.NumberFormat(CURRENCY_LOCALES[currency] || 'es-PE', {
    style: 'currency',
    currency: currency || 'PEN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatRatePercent(decimalRate, decimals = 4) {
  if (decimalRate === null || decimalRate === undefined || decimalRate === '') return '—';
  const num = Number(decimalRate);
  if (Number.isNaN(num)) return '—';
  return `${(num * 100).toFixed(decimals)} %`;
}

export function formatDate(value) {
  if (!value) return '—';
  const str = String(value);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return str;
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value).replace('T', ' ');
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRateDescriptor(rate) {
  if (!rate) return '—';
  const pct = formatRatePercent(rate.value, 2);
  const typeLabel = rate.type === 'NOMINAL' ? 'Nominal' : 'Efectiva';
  const periodLabel = rate.period === 'MONTHLY' ? 'mensual' : 'anual';
  const capLabel =
    rate.type === 'NOMINAL' && rate.capitalization
      ? `, cap. ${rate.capitalization === 'DAILY' ? 'diaria' : 'mensual'}`
      : '';
  return `${pct} ${typeLabel} ${periodLabel}${capLabel}`;
}

/**
 * Convierte a TEA equivalente siguiendo exactamente la convención 30/360 del backend
 * (InterestRate.java: year=360, month=30, day=1). Solo vista previa informativa;
 * el cálculo definitivo siempre se ejecuta en el backend.
 */
export function previewTeaFromRate({ type, percentValue, period, capitalization }) {
  const num = Number(percentValue);
  if (Number.isNaN(num) || num < 0 || num > 100) return null;
  const decimal = num / 100;
  const periodDays = period === 'MONTHLY' ? 30 : 360;
  const periodsPerYear = 360 / periodDays;

  if (type === 'EFFECTIVE') {
    const tea = Math.pow(1 + decimal, periodsPerYear) - 1;
    return Number(tea.toFixed(9));
  }

  if (type === 'NOMINAL') {
    const capDays = capitalization === 'DAILY' ? 1 : 30;
    const compoundingsPerYear = 360 / capDays;
    const annualNominal = decimal * periodsPerYear;
    const periodicRate = annualNominal / compoundingsPerYear;
    const tea = Math.pow(1 + periodicRate, compoundingsPerYear) - 1;
    return Number(tea.toFixed(9));
  }

  return null;
}

export function toIsoLocalDateTime(inputValue) {
  if (!inputValue) return undefined;
  return inputValue.length === 16 ? `${inputValue}:00` : inputValue;
}
