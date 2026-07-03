import type { UserRole } from './auth';

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  blocked: boolean;
  razorpayReady: boolean;
  razorpayLinkedAccountId?: string | null;
}

export type AdminUserUpdate = Pick<
  AdminUser,
  'name' | 'phone' | 'email' | 'role' | 'razorpayLinkedAccountId'
>;

export interface AdminUserCreateRequest {
  name: string;
  phone: string;
  email: string;
  password: string;
  razorpayLinkedAccountId?: string;
}
