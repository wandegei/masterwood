export const formatUGX = (value) => {
  const amount = Number(value || 0);
  return `UGX ${amount.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
};

export const shortDate = (value) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
};

export const slugify = (value = '') =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

export const AVAILABILITY = {
  in_stock: { label: 'In stock', tone: 'bg-forest/10 text-forest' },
  made_to_order: { label: 'Made to order', tone: 'bg-gold/25 text-forest' },
  out_of_stock: { label: 'Unavailable', tone: 'bg-charcoal/10 text-charcoal/60' },
};

export const ORDER_STATUS = [
  { value: 'pending', label: 'Received' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'in_production', label: 'In production' },
  { value: 'ready', label: 'Ready' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const PAYMENT_METHODS = [
  { value: 'mtn_momo', label: 'MTN Mobile Money', hint: 'Pay by MTN MoMo' },
  { value: 'airtel_money', label: 'Airtel Money', hint: 'Pay by Airtel Money' },
  { value: 'bank_transfer', label: 'Bank transfer', hint: 'Bank details on confirmation' },
  { value: 'cash_on_delivery', label: 'Cash on delivery', hint: 'Pay when it arrives' },
];