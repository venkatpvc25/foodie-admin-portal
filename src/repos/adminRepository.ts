import type { AdminAuditLog } from '../models/auditLog';
import type { AdminCoupon, AdminCouponRequest } from '../models/coupon';
import type { AdminDashboard } from '../models/dashboard';
import type { AdminOrder, AdminOrderDetail, AdminOrderUpdate, OrderStatus, PaymentStatus } from '../models/order';
import type {
  AdminMenuItem,
  AdminMenuItemUpdate,
  AdminRestaurant,
  AdminRestaurantRequest,
  BulkMenuUploadRequest,
  BulkMenuUploadResponse,
} from '../models/restaurant';
import type { AdminUser, AdminUserCreateRequest, AdminUserUpdate } from '../models/user';
import type { UserRole } from '../models/auth';
import { apiClient } from '../services/apiClient';

export interface UserFilters {
  role?: UserRole | '';
  search?: string;
  blocked?: string | boolean;
  missingRazorpayAccount?: string | boolean;
}

export interface OrderFilters {
  status?: OrderStatus | '';
  paymentStatus?: PaymentStatus | '';
  restaurantId?: string;
  customerId?: string;
  deliveryPartnerId?: string;
}

export interface AuditLogFilters {
  actorId?: string;
  actor?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
}

export interface RestaurantFilters {
  search?: string;
  open?: string;
  approved?: string;
  suspended?: string;
  missingRazorpayAccount?: string;
}

export interface CouponFilters {
  active?: string;
  restaurantId?: string;
}

export interface MenuFilters {
  available?: string;
  categoryId?: string;
}

export const adminRepository = {
  getDashboard() {
    return apiClient.get<AdminDashboard>('/admin/dashboard');
  },
  getAuditLogs(filters: AuditLogFilters) {
    return apiClient.get<AdminAuditLog[]>('/audit-logs', { ...filters });
  },
  getUsers(filters: UserFilters) {
    return apiClient.get<AdminUser[]>('/admin/users', { ...filters });
  },
  getUser(id: string) {
    return apiClient.get<AdminUser>(`/admin/users/${id}`);
  },
  updateUser(id: string, payload: AdminUserUpdate) {
    return apiClient.patch<AdminUser>(`/admin/users/${id}`, payload);
  },
  createRestaurantOwner(payload: AdminUserCreateRequest) {
    return apiClient.post<AdminUser>('/admin/users/restaurant-owners', payload);
  },
  createDeliveryPartner(payload: AdminUserCreateRequest) {
    return apiClient.post<AdminUser>('/admin/users/delivery-partners', payload);
  },
  blockUser(id: string) {
    return apiClient.post<AdminUser>(`/admin/users/${id}/block`);
  },
  unblockUser(id: string) {
    return apiClient.post<AdminUser>(`/admin/users/${id}/unblock`);
  },
  getRestaurants(filters: RestaurantFilters = {}) {
    return apiClient.get<AdminRestaurant[]>('/admin/restaurants', { ...filters });
  },
  getRestaurant(id: string) {
    return apiClient.get<AdminRestaurant>(`/admin/restaurants/${id}`);
  },
  createRestaurant(payload: AdminRestaurantRequest) {
    return apiClient.post<AdminRestaurant>('/admin/restaurants', payload);
  },
  updateRestaurant(id: string, payload: AdminRestaurantRequest) {
    return apiClient.patch<AdminRestaurant>(`/admin/restaurants/${id}`, payload);
  },
  approveRestaurant(id: string) {
    return apiClient.post<AdminRestaurant>(`/admin/restaurants/${id}/approve`);
  },
  suspendRestaurant(id: string) {
    return apiClient.post<AdminRestaurant>(`/admin/restaurants/${id}/suspend`);
  },
  unsuspendRestaurant(id: string) {
    return apiClient.post<AdminRestaurant>(`/admin/restaurants/${id}/unsuspend`);
  },
  getMenuItems(restaurantId: string, filters: MenuFilters = {}) {
    return apiClient.get<AdminMenuItem[]>(`/admin/restaurants/${restaurantId}/menu`, { ...filters });
  },
  updateMenuItem(restaurantId: string, menuItemId: string, payload: AdminMenuItemUpdate) {
    return apiClient.patch<AdminMenuItem>(`/admin/restaurants/${restaurantId}/menu/${menuItemId}`, payload);
  },
  enableMenuItem(restaurantId: string, menuItemId: string) {
    return apiClient.post<AdminMenuItem>(`/admin/restaurants/${restaurantId}/menu/${menuItemId}/enable`);
  },
  disableMenuItem(restaurantId: string, menuItemId: string) {
    return apiClient.post<AdminMenuItem>(`/admin/restaurants/${restaurantId}/menu/${menuItemId}/disable`);
  },
  bulkUploadAdminMenu(restaurantId: string, payload: BulkMenuUploadRequest) {
    return apiClient.post<BulkMenuUploadResponse>(`/admin/restaurants/${restaurantId}/menu/bulk`, payload);
  },
  bulkUploadRestaurantOwnerMenu(restaurantId: string, payload: BulkMenuUploadRequest) {
    return apiClient.post<BulkMenuUploadResponse>(`/restaurants/${restaurantId}/menu/bulk`, payload);
  },
  getOrders(filters: OrderFilters) {
    return apiClient.get<AdminOrder[]>('/admin/orders', { ...filters });
  },
  async getOrder(id: string) {
    return normalizeOrderDetail(await apiClient.get<AdminOrderDetail>(`/admin/orders/${id}`));
  },
  updateOrder(id: string, payload: AdminOrderUpdate) {
    return apiClient.patch<AdminOrder>(`/admin/orders/${id}`, payload);
  },
  async retryDeliveryPayout(id: string) {
    return normalizeOrderDetail(await apiClient.post<AdminOrderDetail>(`/admin/orders/${id}/delivery-payout/retry`));
  },
  getCoupons(filters: CouponFilters = {}) {
    return apiClient.get<AdminCoupon[]>('/admin/coupons', { ...filters });
  },
  getCoupon(id: string) {
    return apiClient.get<AdminCoupon>(`/admin/coupons/${id}`);
  },
  createCoupon(payload: AdminCouponRequest) {
    return apiClient.post<AdminCoupon>('/admin/coupons', payload);
  },
  updateCoupon(id: string, payload: AdminCouponRequest) {
    return apiClient.put<AdminCoupon>(`/admin/coupons/${id}`, payload);
  },
  activateCoupon(id: string) {
    return apiClient.patch<AdminCoupon>(`/admin/coupons/${id}/activate`, {});
  },
  deactivateCoupon(id: string) {
    return apiClient.patch<AdminCoupon>(`/admin/coupons/${id}/deactivate`, {});
  },
  deleteCoupon(id: string) {
    return apiClient.delete<void>(`/admin/coupons/${id}`);
  },
};

function normalizeOrderDetail(detail: AdminOrderDetail): AdminOrder {
  return {
    ...detail.order,
    paymentTimeline: detail.paymentTimeline,
    razorpayOrderId: detail.razorpayOrderId ?? detail.order.razorpayOrderId,
    razorpayPaymentId: detail.razorpayPaymentId ?? detail.order.razorpayPaymentId,
    restaurantTransferId:
      detail.restaurantRazorpayTransferId ?? detail.order.restaurantTransferId,
    adminTransferId: detail.adminRazorpayTransferId ?? detail.order.adminTransferId,
    deliveryTransferId:
      detail.deliveryPartnerRazorpayTransferId ?? detail.order.deliveryTransferId,
    deliveryPartnerRazorpayTransferId:
      detail.deliveryPartnerRazorpayTransferId ??
      detail.order.deliveryPartnerRazorpayTransferId,
    deliveryPayoutStatus:
      detail.deliveryPayoutStatus ?? detail.order.deliveryPayoutStatus,
    deliveryPartnerPayoutAmount:
      detail.deliveryPartnerPayoutAmount ??
      detail.order.deliveryPartnerPayoutAmount,
    refundSupported: detail.refundSupported ?? detail.order.refundSupported,
    refundEligible: detail.refundEligible ?? detail.order.refundEligible,
    refundStatus: detail.refundStatus ?? detail.order.refundStatus,
  };
}
