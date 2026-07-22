import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../src/modules/auth/auth.service';
import { PRISMA_CLIENT } from '../src/common/modules/prisma.module';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: JwtService;

  const mockPrisma = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-access-token'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PRISMA_CLIENT, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get(PRISMA_CLIENT);
    jwtService = module.get<JwtService>(JwtService);
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerInput = {
      email: 'test@example.com',
      username: 'testuser',
      password: 'Password123!',
      displayName: 'Test User',
    };

    it('should create user and return tokens', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: registerInput.email,
        username: registerInput.username,
        displayName: registerInput.displayName,
        role: 'USER',
        isEmailVerified: false,
        isMfaEnabled: false,
        passwordHash: 'hashed-password',
      });
      mockPrisma.refreshToken.create.mockResolvedValue({});

      const result = await service.register(registerInput);

      expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [{ email: registerInput.email }, { username: registerInput.username }],
          deletedAt: null,
        },
      });
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          email: registerInput.email,
          username: registerInput.username,
        }),
      });
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('tokens');
      expect(result.tokens).toHaveProperty('accessToken', 'mock-access-token');
      expect(result.tokens).toHaveProperty('refreshToken');
      expect(result.user.email).toBe(registerInput.email);
    });

    it('should throw ConflictException if email already exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'existing',
        email: registerInput.email,
        username: 'other',
      });

      await expect(service.register(registerInput)).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if username already exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'existing',
        email: 'other@example.com',
        username: registerInput.username,
      });

      await expect(service.register(registerInput)).rejects.toThrow(ConflictException);
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const loginInput = { email: 'test@example.com', password: 'Password123!' };

    it('should validate credentials and return tokens', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        email: loginInput.email,
        passwordHash: 'correct-hash',
        role: 'USER',
        username: 'testuser',
        isEmailVerified: false,
        isMfaEnabled: false,
      });
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.refreshToken.create.mockResolvedValue({});

      jest.mock('@typingmaster/utils', () => ({
        comparePassword: jest.fn().mockResolvedValue(true),
        generateRandomToken: jest.fn().mockReturnValue('mock-refresh-token'),
        hashToken: jest.fn().mockReturnValue('hashed-token'),
      }));

      const utils = await import('@typingmaster/utils');
      jest.spyOn(utils, 'comparePassword').mockResolvedValue(true);
      jest.spyOn(utils, 'generateRandomToken').mockReturnValue('mock-refresh-token' as any);
      jest.spyOn(utils, 'hashToken').mockReturnValue('hashed-token' as any);

      const result = await service.login(loginInput);

      expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
        where: { email: loginInput.email, deletedAt: null },
      });
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { lastLoginAt: expect.any(Date) },
      });
      expect(result).toHaveProperty('tokens');
      expect(result.user.email).toBe(loginInput.email);
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(service.login(loginInput)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for bad password', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        email: loginInput.email,
        passwordHash: 'correct-hash',
      });

      const utils = await import('@typingmaster/utils');
      jest.spyOn(utils, 'comparePassword').mockResolvedValue(false);

      await expect(service.login(loginInput)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refreshToken', () => {
    it('should return new tokens for valid refresh token', async () => {
      mockPrisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        token: 'hashed-token',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 86400000),
      });
      mockPrisma.refreshToken.update.mockResolvedValue({});
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        role: 'USER',
      });
      mockPrisma.refreshToken.create.mockResolvedValue({});

      const result = await service.refreshToken('valid-refresh-token');

      expect(mockPrisma.refreshToken.findUnique).toHaveBeenCalled();
      expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
        data: { revokedAt: expect.any(Date) },
      });
      expect(result).toHaveProperty('accessToken', 'mock-access-token');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw UnauthorizedException for revoked token', async () => {
      mockPrisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        token: 'hashed-token',
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 86400000),
      });

      await expect(service.refreshToken('revoked-token')).rejects.toThrow(UnauthorizedException);
      expect(mockPrisma.refreshToken.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for expired token', async () => {
      mockPrisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        token: 'hashed-token',
        revokedAt: null,
        expiresAt: new Date(Date.now() - 86400000),
      });

      await expect(service.refreshToken('expired-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if token not found', async () => {
      mockPrisma.refreshToken.findUnique.mockResolvedValue(null);

      await expect(service.refreshToken('nonexistent-token')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('forgotPassword', () => {
    it('should create reset token when user exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
      });
      mockPrisma.refreshToken.create.mockResolvedValue({});

      await service.forgotPassword({ email: 'test@example.com' });

      expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
        where: { email: 'test@example.com', deletedAt: null },
      });
      expect(mockPrisma.refreshToken.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: 'user-1',
          expiresAt: expect.any(Date),
        }),
      });
    });

    it('should silently succeed when user does not exist', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(service.forgotPassword({ email: 'nonexistent@example.com' })).resolves.not.toThrow();
      expect(mockPrisma.refreshToken.create).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    it('should update password when token is valid', async () => {
      mockPrisma.refreshToken.findFirst.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        token: 'hashed-token',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 3600000),
      });
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.refreshToken.update.mockResolvedValue({});

      await service.resetPassword({ token: 'valid-token', password: 'NewPassword123!' });

      expect(mockPrisma.refreshToken.findFirst).toHaveBeenCalled();
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { passwordHash: expect.any(String) },
      });
      expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('should throw BadRequestException for invalid token', async () => {
      mockPrisma.refreshToken.findFirst.mockResolvedValue(null);

      await expect(
        service.resetPassword({ token: 'invalid-token', password: 'NewPassword123!' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for expired token', async () => {
      mockPrisma.refreshToken.findFirst.mockResolvedValue({
        id: 'rt-1',
        userId: 'user-1',
        token: 'hashed-token',
        revokedAt: null,
        expiresAt: new Date(Date.now() - 3600000),
      });

      await expect(
        service.resetPassword({ token: 'expired-token', password: 'NewPassword123!' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
