import { CertificateLevel } from './enums';

export interface Certificate {
  id: string;
  userId: string;
  title: string;
  description: string;
  level: CertificateLevel;
  imageUrl?: string;
  pdfUrl?: string;
  metadata: CertificateMetadata;
  isPublished: boolean;
  isRevoked: boolean;
  issuedAt: Date;
  revokedAt?: Date;
  expiresAt?: Date;
}

export interface CertificateMetadata {
  averageWpm: number;
  averageAccuracy: number;
  totalLessons: number;
  totalTime: number;
  courseId?: string;
  courseName?: string;
  milestones: string[];
}

export interface CreateCertificateDto {
  userId: string;
  title: string;
  description: string;
  level: CertificateLevel;
  metadata: CertificateMetadata;
}

export interface CertificateTemplate {
  id: string;
  name: string;
  level: CertificateLevel;
  design: Record<string, unknown>;
  isDefault: boolean;
}
