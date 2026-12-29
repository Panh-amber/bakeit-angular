export interface Coupon {
  code: string;
  label: string;
  discount(subtotal: number): number;
}

export const COUPONS: Coupon[] = [
  { code: 'BAKEIT10', label: 'Giảm 10%', discount: (subtotal) => Math.round(subtotal * 0.1) },
  { code: 'GIAM50K', label: 'Giảm 50.000đ', discount: (subtotal) => Math.min(subtotal, 50000) },
];

export function findCoupon(code: string): Coupon | undefined {
  return COUPONS.find((coupon) => coupon.code === code.trim().toUpperCase());
}
