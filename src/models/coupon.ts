export interface AdminCoupon {
  id: string;
  code: string;
  description?: string;
  active: boolean;
  restaurantId?: string | null;
  restaurantName?: string;
  discountType?: CouponDiscountType;
  discountValue?: number;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number | null;
  validFrom?: string | null;
  validTo?: string | null;
  validUntil?: string | null;
  usageLimit?: number | null;
  usedCount?: number;
}

export type CouponDiscountType = 'PERCENTAGE' | 'FIXED' | 'FLAT';

export interface AdminCouponRequest {
  code: string;
  description?: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  restaurantId?: string | null;
  active: boolean;
  validFrom?: string;
  validTo?: string;
  usageLimit?: number;
}
