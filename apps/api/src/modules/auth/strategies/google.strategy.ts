import { Injectable, Inject } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { config } from '../../../config/app.config';
import { SocialAuthService } from '../services/social-auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    private socialAuthService: SocialAuthService,
  ) {
    super({
      clientID: config.oauth.google.clientId,
      clientSecret: config.oauth.google.clientSecret,
      callbackURL: config.oauth.google.callbackUrl,
      scope: ['profile', 'email'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): Promise<any> {
    try {
      const { id, emails, displayName, photos } = profile;
      const email = emails?.[0]?.value;
      const avatarUrl = photos?.[0]?.value;

      let user = await this.socialAuthService.findUserBySocial('GOOGLE', id);

      if (!user && email) {
        user = await this.prisma.user.findFirst({
          where: { email, deletedAt: null },
        });

        if (user) {
          await this.socialAuthService.linkSocialAccount(user.id, 'GOOGLE', id, { email, displayName, avatarUrl });
        }
      }

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            email: email || `google-${id}@typingmaster.ai`,
            username: `google_${id.slice(-8)}`,
            displayName: displayName || `Google User`,
            passwordHash: '',
            provider: 'GOOGLE',
            providerId: id,
            isEmailVerified: true,
            settings: { create: {} },
          },
        });
      }

      await this.socialAuthService.linkSocialAccount(user.id, 'GOOGLE', id, { email, displayName, avatarUrl });

      done(null, user);
    } catch (err) {
      done(err, null);
    }
  }
}
