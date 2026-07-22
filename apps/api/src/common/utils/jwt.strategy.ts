import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { config } from '../../config/app.config';
import { JwtPayload } from '@typingmaster/types';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwt.secret,
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isEmailVerified: true,
        isMfaEnabled: true,
        xp: true,
        coins: true,
        level: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return user;
  }
}
