import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { CertificateLevel } from '@typingmaster/types';

@Injectable()
export class CertificatesService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async create(
    userId: string,
    title: string,
    description: string,
    level: CertificateLevel,
    metadata: Record<string, unknown>,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.certificate.create({
      data: {
        userId,
        title,
        description,
        level,
        metadata,
        issuedAt: new Date(),
      },
    });
  }

  async findAll(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { userId, isRevoked: false };

    const [items, total] = await Promise.all([
      this.prisma.certificate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { issuedAt: 'desc' },
      }),
      this.prisma.certificate.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(certificateId: string) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { id: certificateId },
      include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });
    if (!certificate) throw new NotFoundException('Certificate not found');
    return certificate;
  }

  async revoke(certificateId: string, userId: string) {
    const certificate = await this.prisma.certificate.findFirst({
      where: { id: certificateId, userId },
    });
    if (!certificate) throw new NotFoundException('Certificate not found');
    if (certificate.isRevoked) throw new BadRequestException('Certificate already revoked');

    return this.prisma.certificate.update({
      where: { id: certificateId },
      data: { isRevoked: true, revokedAt: new Date() },
    });
  }

  async getByLevel(level: CertificateLevel, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { level, isRevoked: false, isPublished: true };

    const [items, total] = await Promise.all([
      this.prisma.certificate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { issuedAt: 'desc' },
        include: { user: { select: { id: true, username: true, displayName: true } } },
      }),
      this.prisma.certificate.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async checkEligibility(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const levels = [
      { level: CertificateLevel.BRONZE, minWpm: 30, minAccuracy: 85, minLessons: 10 },
      { level: CertificateLevel.SILVER, minWpm: 45, minAccuracy: 90, minLessons: 25 },
      { level: CertificateLevel.GOLD, minWpm: 60, minAccuracy: 93, minLessons: 50 },
      { level: CertificateLevel.PLATINUM, minWpm: 75, minAccuracy: 95, minLessons: 100 },
      { level: CertificateLevel.DIAMOND, minWpm: 90, minAccuracy: 97, minLessons: 200 },
    ];

    return levels.map((l) => ({
      ...l,
      isEligible: user.averageWpm >= l.minWpm && user.averageAccuracy >= l.minAccuracy && user.totalLessons >= l.minLessons,
      currentWpm: user.averageWpm,
      currentAccuracy: user.averageAccuracy,
      currentLessons: user.totalLessons,
    }));
  }
}
