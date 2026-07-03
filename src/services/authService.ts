import type { AuthSession, LoginRequest, PhoneLoginRequest, PhoneOtpRequest } from '../models/auth';
import { apiClient } from './apiClient';

function normalizeSession(payload: unknown): AuthSession {
  const data = payload as Record<string, unknown>;
  return {
    accessToken: String(data.accessToken ?? data.token ?? ''),
    refreshToken: data.refreshToken ? String(data.refreshToken) : undefined,
    role: data.role as AuthSession['role'],
    name: data.name ? String(data.name) : undefined,
    userId: data.userId || data.id ? String(data.userId ?? data.id) : undefined,
  };
}

export const authService = {
  async login(request: LoginRequest) {
    return normalizeSession(await apiClient.post('/auth/login', request));
  },
  async requestPhoneOtp(request: PhoneOtpRequest) {
    await apiClient.post('/auth/login/phone/otp', request);
  },
  async loginWithPhone(request: PhoneLoginRequest) {
    return normalizeSession(await apiClient.post('/auth/login/phone', request));
  },
};
