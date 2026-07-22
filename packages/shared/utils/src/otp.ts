import { generateNumericCode, hashToken } from './crypto';

export interface OtpData {
  hash: string;
  code: string;
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
}

export function createOtp(ttlMinutes = 10, maxAttempts = 5): OtpData {
  const code = generateNumericCode(6);
  return {
    code,
    hash: hashToken(code),
    expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000),
    attempts: 0,
    maxAttempts,
  };
}

export function verifyOtp(otp: OtpData, code: string): { valid: boolean; reason?: string } {
  if (otp.attempts >= otp.maxAttempts) {
    return { valid: false, reason: 'MAX_ATTEMPTS_EXCEEDED' };
  }
  if (new Date() > otp.expiresAt) {
    return { valid: false, reason: 'EXPIRED' };
  }
  if (hashToken(code) !== otp.hash) {
    return { valid: false, reason: 'INVALID_CODE' };
  }
  return { valid: true };
}
