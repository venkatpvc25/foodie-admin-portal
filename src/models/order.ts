export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface AdminOrder {
  id: string;
  orderNumber?: string;
  customerId?: string;
  customerName?: string;
  restaurantId?: string;
  restaurantName?: string;
  deliveryPartnerId?: string;
  deliveryPartnerName?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal?: number;
  deliveryCharge?: number;
  deliveryTipAmount?: number;
  tax?: number;
  discountAmount?: number;
  total?: number;
  totalAmount?: number;
  grossAmount?: number;
  createdAt?: string;
  paymentTimeline?: Array<{ status: string; message?: string; createdAt?: string }>;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  restaurantTransferId?: string | null;
  adminTransferId?: string | null;
  deliveryTransferId?: string | null;
  deliveryPartnerRazorpayTransferId?: string | null;
  deliveryPayoutStatus?: string | null;
  deliveryPayoutFailureReason?: string | null;
  deliveryPartnerPayoutAmount?: number | null;
  refundSupported?: boolean;
  refundEligible?: boolean;
  refundStatus?: string | null;
  refundReason?: string | null;
}

export interface AdminOrderDetail {
  order: AdminOrder;
  paymentTimeline?: Array<{ status: string; message?: string; createdAt?: string }>;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  restaurantRazorpayTransferId?: string | null;
  adminRazorpayTransferId?: string | null;
  deliveryPartnerRazorpayTransferId?: string | null;
  deliveryPayoutStatus?: string | null;
  deliveryPartnerPayoutAmount?: number | null;
  refundSupported?: boolean;
  refundEligible?: boolean;
  refundStatus?: string | null;
}

export interface AdminOrderUpdate {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryPartnerId?: string;
}
