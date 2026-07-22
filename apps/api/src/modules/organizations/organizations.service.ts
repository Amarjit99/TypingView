import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

@Injectable()
export class OrganizationsService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async create(data: { name: string; slug: string; description: string; domain?: string; logoUrl?: string; website?: string; industry?: string; size?: string }, ownerId: string) {
    const existingSlug = await this.prisma.organization.findUnique({ where: { slug: data.slug } });
    if (existingSlug) throw new BadRequestException('Organization slug already exists');

    if (data.domain) {
      const existingDomain = await this.prisma.organization.findUnique({ where: { domain: data.domain } });
      if (existingDomain) throw new BadRequestException('Organization domain already exists');
    }

    const org = await this.prisma.organization.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        domain: data.domain,
        logoUrl: data.logoUrl,
        website: data.website,
        industry: data.industry,
        size: data.size,
        settings: {
          maxTeachers: 10,
          maxStudents: 100,
          allowSocialLogin: true,
          requireMfa: false,
          sessionTimeout: 60,
          ipWhitelist: [],
          features: {},
        },
      },
    });

    await this.prisma.organizationMember.create({
      data: {
        organizationId: org.id,
        userId: ownerId,
        role: 'OWNER',
        status: 'ACTIVE',
        permissions: ['*'],
      },
    });

    return org;
  }

  async findAll(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = { isActive: true, deletedAt: null };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { members: true } } },
      }),
      this.prisma.organization.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(orgId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true, email: true, role: true },
            },
          },
        },
      },
    });
    if (!org || org.deletedAt) throw new NotFoundException('Organization not found');
    return org;
  }

  async findBySlug(slug: string) {
    const org = await this.prisma.organization.findUnique({
      where: { slug },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatarUrl: true, role: true },
            },
          },
        },
      },
    });
    if (!org || org.deletedAt) throw new NotFoundException('Organization not found');
    return org;
  }

  async update(orgId: string, userId: string, data: { name?: string; description?: string; domain?: string; logoUrl?: string; website?: string; industry?: string; size?: string }) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const org = await this.prisma.organization.findUnique({ where: { id: orgId } });
    if (!org || org.deletedAt) throw new NotFoundException('Organization not found');

    return this.prisma.organization.update({ where: { id: orgId }, data });
  }

  async delete(orgId: string, userId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (!membership || membership.role !== 'OWNER') {
      throw new ForbiddenException('Only the owner can delete the organization');
    }

    await this.prisma.organization.update({
      where: { id: orgId },
      data: { isActive: false, deletedAt: new Date() },
    });

    return { message: 'Organization deleted' };
  }

  async getMyOrganizations(userId: string) {
    return this.prisma.organization.findMany({
      where: {
        members: { some: { userId, status: 'ACTIVE' } },
        deletedAt: null,
      },
      include: {
        _count: { select: { members: true } },
        members: {
          where: { userId },
          select: { role: true, status: true, joinedAt: true },
        },
      },
    });
  }

  async inviteMember(orgId: string, inviterId: string, email: string, role: 'TEACHER' | 'STUDENT') {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: inviterId } },
    });
    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('User with this email not found');

    const existing = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: user.id } },
    });
    if (existing) throw new BadRequestException('User is already a member');

    const member = await this.prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: user.id,
        role,
        status: 'INVITED',
        invitedBy: inviterId,
      },
      include: {
        user: { select: { id: true, username: true, displayName: true, email: true } },
      },
    });

    return member;
  }

  async removeMember(orgId: string, requesterId: string, memberId: string) {
    const requesterMembership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: requesterId } },
    });
    if (!requesterMembership || !['OWNER', 'ADMIN'].includes(requesterMembership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const targetMembership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: memberId } },
    });
    if (!targetMembership) throw new NotFoundException('Member not found');
    if (targetMembership.role === 'OWNER') {
      throw new BadRequestException('Cannot remove the owner');
    }

    await this.prisma.organizationMember.delete({
      where: { organizationId_userId: { organizationId: orgId, userId: memberId } },
    });

    return { message: 'Member removed' };
  }

  async acceptInvitation(orgId: string, userId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (!membership) throw new NotFoundException('Invitation not found');
    if (membership.status !== 'INVITED') throw new BadRequestException('No pending invitation');

    await this.prisma.organizationMember.update({
      where: { organizationId_userId: { organizationId: orgId, userId } },
      data: { status: 'ACTIVE', joinedAt: new Date() },
    });

    return { message: 'Invitation accepted' };
  }

  async rejectInvitation(orgId: string, userId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });
    if (!membership) throw new NotFoundException('Invitation not found');
    if (membership.status !== 'INVITED') throw new BadRequestException('No pending invitation');

    await this.prisma.organizationMember.delete({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });

    return { message: 'Invitation rejected' };
  }

  async updateMemberRole(orgId: string, requesterId: string, memberId: string, role: 'ADMIN' | 'TEACHER' | 'STUDENT') {
    const requesterMembership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: requesterId } },
    });
    if (!requesterMembership || requesterMembership.role !== 'OWNER') {
      throw new ForbiddenException('Only the owner can change roles');
    }

    const targetMembership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: memberId } },
    });
    if (!targetMembership) throw new NotFoundException('Member not found');

    return this.prisma.organizationMember.update({
      where: { organizationId_userId: { organizationId: orgId, userId: memberId } },
      data: { role },
    });
  }

  async getTeacherDashboard(orgId: string, teacherId: string) {
    const membership = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId: teacherId } },
    });
    if (!membership || membership.role === 'STUDENT') {
      throw new ForbiddenException('Access denied');
    }

    const students = await this.prisma.organizationMember.findMany({
      where: { organizationId: orgId, role: 'STUDENT', status: 'ACTIVE' },
      include: {
        user: {
          select: {
            id: true, username: true, displayName: true, averageWpm: true, averageAccuracy: true,
            totalLessons: true, lastLoginAt: true,
          },
        },
      },
    });

    const totalStudents = students.length;
    const activeStudents = students.filter((s) => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return s.user.lastLoginAt && s.user.lastLoginAt >= sevenDaysAgo;
    }).length;

    const avgWpm = students.length > 0
      ? Math.round(students.reduce((s, m) => s + m.user.averageWpm, 0) / students.length)
      : 0;
    const avgAccuracy = students.length > 0
      ? Math.round((students.reduce((s, m) => s + m.user.averageAccuracy, 0) / students.length) * 100) / 100
      : 0;

    return {
      totalStudents,
      activeStudents,
      averageClassWpm: avgWpm,
      averageClassAccuracy: avgAccuracy,
      studentPerformance: students.map((s) => ({
        userId: s.user.id,
        username: s.user.username,
        displayName: s.user.displayName,
        wpm: s.user.averageWpm,
        accuracy: s.user.averageAccuracy,
        improvement: 0,
        lessonsCompleted: s.user.totalLessons,
        lastActive: s.user.lastLoginAt ?? s.joinedAt,
      })),
      recentActivity: [],
      assignments: [],
    };
  }
}
