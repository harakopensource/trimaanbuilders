export function formatINR(amount: number, purpose?: 'sell' | 'rent' | 'lease'): string {
  if (!Number.isFinite(amount)) return 'Price on Request';
  if (purpose === 'rent' || purpose === 'lease') {
    if (amount >= 100000) {
      return `₹ ${(amount / 100000).toFixed(2).replace(/\.00$/, '')} Lac / mo`;
    }
    return `₹ ${amount.toLocaleString('en-IN')} / mo`;
  }
  if (amount >= 10000000) {
    return `₹ ${(amount / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (amount >= 100000) {
    return `₹ ${(amount / 100000).toFixed(2).replace(/\.00$/, '')} Lac`;
  }
  return `₹ ${amount.toLocaleString('en-IN')}`;
}

export function formatAreaUnit(size?: number, unit?: string): string {
  if (!size) return '-';
  const shortUnit =
    unit === 'Square Feet'
      ? 'sq.ft.'
      : unit === 'Square Yard'
        ? 'sq.yd.'
        : unit === 'Square Meter'
          ? 'sq.m.'
          : unit || 'sq.ft.';
  return `${size.toLocaleString('en-IN')} ${shortUnit}`;
}

export function formatPurposeLabel(purpose: string): string {
  if (purpose === 'rent') return 'For Rent';
  if (purpose === 'lease') return 'For Lease';
  return 'For Sale';
}

export function buildWhatsAppLink(phone: string, propertyTitle: string, code: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(
    `Hello, I am interested in property ${code} (${propertyTitle}) listed on Trimaan Real Estate And Developer.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function getCoverImage(images?: Array<{ url: string; isCover?: boolean }>): string {
  if (!images || images.length === 0) {
    return '/demo-media/hero_trimaan_estate_1794572371782.jpg';
  }
  const cover = images.find((img) => img.isCover) || images[0];
  return cover.url;
}
