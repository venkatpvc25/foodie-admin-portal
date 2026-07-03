export type UserRole = 'ADMIN' | 'CUSTOMER' | 'RESTAURANT' | 'DELIVERY_PARTNER';

export interface LoginRequest {
  email?: string;
  password: string;
}

export interface PhoneOtpRequest {
  phone: string;
}

export interface PhoneLoginRequest {
  phone: string;
  verificationCode: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  role: UserRole;
  name?: string;
  userId?: string;
}
