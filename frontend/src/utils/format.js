export const LOW_STOCK_THRESHOLD = 10;

export function formatCurrency(value) {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getStockBadge(qty) {
  const count = Number(qty ?? 0);
  if (count <= 0) {
    return {
      label: 'Out of Stock',
      className: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    };
  }
  if (count < LOW_STOCK_THRESHOLD) {
    return {
      label: 'Low Stock',
      className: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    };
  }
  return {
    label: 'In Stock',
    className: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  };
}

export const ORDER_STATUSES = ['PLACED', 'SHIPPED', 'CANCELLED'];

export function getOrderStatusStyle(status) {
  switch (status) {
    case 'SHIPPED':
      return 'bg-teal-500/15 text-teal-300 border-teal-500/30';
    case 'CANCELLED':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'PLACED':
    default:
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  }
}
