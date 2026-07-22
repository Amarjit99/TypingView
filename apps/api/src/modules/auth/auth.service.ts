import { Injectable, UnauthorizedException, ConflictException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { hashPassword, comparePassword, generateRandomToken, hashToken, generateUsername } from '@typingmaster/utils';
import { LoginInput, RegisterInput, ForgotPasswordInput, ResetPasswordInput, VerifyOtpInput, JwtPayload, AuthTokens, AuthenticatedUser } from '@typingmaster/types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    private jwtService: JwtService,
  ) {}

  async register(input: RegisterInput): Promise<{ user: AuthenticatedUser; tokens: AuthTokens }> {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: input.email }, { username: input.username }],
        deletedAt: null,
      },
    });
    if (existingUser) {
      if (existingUser.email === input.email) throw new ConflictException('Email already registered');
      throw new ConflictException('Username already taken');
    }

    const passwordHash = await hashPassword(input.password);
    const displayName = input.displayName || input.username;

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        username: input.username,
        displayName,
        passwordHash,
        settings: { create: {} },
      },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    return {
      user: { id: user.id, email: user.email, username: user.username, role: user.role as any, isEmailVerified: user.isEmailVerified, isMfaEnabled: user.isMfaEnabled },
      tokens,
    };
  }

  async login(input: LoginInput): Promise<{ user: AuthenticatedUser; tokens: AuthTokens }> {
    const user = await this.prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
    });
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const isValidPassword = await comparePassword(input.password, user.passwordHash);
    if (!isValidPassword) throw new UnauthorizedException('Invalid email or password');

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    return {
      user: { id: user.id, email: user.email, username: user.username, role: user.role as any, isEmailVerified: user.isEmailVerified, isMfaEnabled: user.isMfaEnabled },
      tokens,
    };
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const storedToken = await this.prisma.refreshToken.findUnique({ where: { token: hashToken(refreshToken) } });
    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    await this.prisma.refreshToken.update({ where: { id: storedToken.id }, data: { revokedAt: new Date() } });
    const user = await this.prisma.user.findUnique({ where: { id: storedToken.userId } });
    if (!user) throw new UnauthorizedException('User not found');
    return this.generateTokens(user.id, user.email, user.role);
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    const user = await this.prisma.user.findFirst({ where: { email: input.email, deletedAt: null } });
    if (user) {
      const resetToken = generateRandomToken();
      const hashedToken = hashToken(resetToken);
      await this.prisma.refreshToken.create({
        data: { userId: user.id, token: hashedToken, expiresAt: new Date(Date.now() + 3600000) },
      });
      // Send email with resetToken
      this.logger.log(`Password reset token for ${input.email}: ${resetToken}`);
    }
  }

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const hashedToken = hashToken(input.token);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: { token: hashedToken, revokedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!storedToken) throw new BadRequestException('Invalid or expired reset token');
    const passwordHash = await hashPassword(input.password);
    await this.prisma.user.update({ where: { id: storedToken.userId }, data: { passwordHash } });
    await this.prisma.refreshToken.update({ where: { id: storedToken.id }, data: { revokedAt: new Date() } });
  }

  async verifyEmail(token: string): Promise<void> {
    const hashedToken = hashToken(token);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: { token: hashedToken, revokedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!storedToken) throw new BadRequestException('Invalid or expired verification token');
    await this.prisma.user.update({ where: { id: storedToken.userId }, data: { isEmailVerified: true } });
    await this.prisma.refreshToken.update({ where: { id: storedToken.id }, data: { revokedAt: new Date() } });
  }

  async generateTokensForUser(user: any): Promise<AuthTokens> {
    return this.generateTokens(user.id, user.email, user.role);
  }

  private async generateTokens(userId: string, email: string, role: string): Promise<AuthTokens> {
    const payload: JwtPayload = { sub: userId, email, role: role as any };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = generateRandomToken();
    const hashedRefreshToken = hashToken(refreshToken);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: hashedRefreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 3600000),
      },
    });
    return { accessToken, refreshToken, expiresIn: 900 };
  }
}
