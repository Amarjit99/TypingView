import { SubscriptionTier, SubscriptionStatus } from './enums';

export interface Subscription {
  id: string;
  userId: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  startDate: Date;
  endDate?: Date;
  trialEndDate?: Date;
  autoRenew: boolean;
  paymentProvider: string;
  paymentProviderId?: string;
  planId: string;
  features: SubscriptionFeature[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionFeature {
  key: string;
  name: string;
  value: string | number | boolean;
  isEnabled: boolean;
}

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionTier;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: 'monthly' | 'yearly';
  features: SubscriptionFeature[];
  isPopular: boolean;
  isActive: boolean;
  maxUsers?: number;
  maxStudents?: number;
  maxCourses?: number;
}

export interface Payment {
  id: string;
  userId: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  paymentProvider: string;
  paymentProviderId?: string;
  invoiceUrl?: string;
  createdAt: Date;
}

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED';

export interface Invoice {
  id: string;
  userId: string;
  subscriptionId: string;
  paymentId: string;
  number: string;
  amount: number;
  currency: string;
  status: string;
  pdfUrl?: string;
  dueDate: Date;
  paidAt?: Date;
  createdAt: Date;
}

export interface CheckoutSession {
  url: string;
  sessionId: string;
  planId: string;
}
