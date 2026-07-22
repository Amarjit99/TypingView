import { Injectable, Inject } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';
import { PRISMA_CLIENT } from '../../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { config } from '../../../config/app.config';
import { SocialAuthService } from '../services/social-auth.service';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    private socialAuthService: SocialAuthService,
  ) {
    super({
      clientID: config.oauth.github.clientId,
      clientSecret: config.oauth.github.clientSecret,
      callbackURL: config.oauth.github.callbackUrl,
      scope: ['user:email'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any, done: (err: any, user?: any) => void): Promise<any> {
    try {
      const { id, emails, displayName, username, photos } = profile;
      const email = emails?.[0]?.value || `${id}@github.local`;
      const avatarUrl = photos?.[0]?.value;

      let user = await this.socialAuthService.findUserBySocial('GITHUB', id);

      if (!user) {
        user = await this.prisma.user.findFirst({
          where: { email, deletedAt: null },
        });

        if (user) {
          await this.socialAuthService.linkSocialAccount(user.id, 'GITHUB', id, { email, displayName, avatarUrl });
        }
      }

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            email,
            username: `github_${id.slice(-8)}`,
            displayName: displayName || username || `GitHub User`,
            passwordHash: '',
            provider: 'GITHUB',
            providerId: id,
            isEmailVerified: true,
            settings: { create: {} },
          },
        });
      }

      await this.socialAuthService.linkSocialAccount(user.id, 'GITHUB', id, { email, displayName, avatarUrl });

      done(null, user);
    } catch (err) {
      done(err, null);
    }
  }
}
