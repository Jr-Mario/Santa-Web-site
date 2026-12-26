export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getDiscountPercent(price: number, discountPrice?: number): number | null {
  if (!discountPrice || discountPrice >= price) return null;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

export function formatDateTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function getDeliveryCharge(method: 'standard' | 'express' | 'gift-wrap', subtotalAfterDiscount: number): number {
  if (method === 'gift-wrap') return 199;
  if (method === 'express') return subtotalAfterDiscount >= 4999 ? 0 : 249;
  return subtotalAfterDiscount >= 1999 ? 0 : 129;
}
