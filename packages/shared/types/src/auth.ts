import { UserRole, AuthProvider } from './enums';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  displayName?: string;
}

export interface SocialLoginRequest {
  provider: AuthProvider;
  code: string;
  redirectUri: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD' | 'MFA' | 'LOGIN';
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface MfaSetupResponse {
  secret: string;
  qrCodeUrl: string;
}

export interface MfaVerifyRequest {
  code: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  isEmailVerified: boolean;
  isMfaEnabled: boolean;
}
