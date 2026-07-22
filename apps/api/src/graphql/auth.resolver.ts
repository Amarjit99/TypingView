import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../common/guards/gql-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthService } from '../modules/auth/auth.service';
import {
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  AuthTokens,
  AuthenticatedUser,
} from '@typingmaster/types';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Query(() => AuthenticatedUser)
  @UseGuards(GqlAuthGuard)
  async me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @Query(() => AuthenticatedUser)
  async login(@Args('input') input: LoginInput) {
    return this.authService.login(input);
  }

  @Query(() => AuthTokens)
  async refreshToken(@Args('refreshToken') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }

  @Mutation(() => AuthenticatedUser)
  async register(@Args('input') input: RegisterInput) {
    return this.authService.register(input);
  }

  @Mutation(() => Boolean)
  async forgotPassword(@Args('input') input: ForgotPasswordInput) {
    await this.authService.forgotPassword(input);
    return true;
  }

  @Mutation(() => Boolean)
  async resetPassword(@Args('input') input: ResetPasswordInput) {
    await this.authService.resetPassword(input);
    return true;
  }

  @Mutation(() => Boolean)
  async verifyEmail(@Args('token') token: string) {
    await this.authService.verifyEmail(token);
    return true;
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard)
  async logout(@CurrentUser('id') userId: string) {
    await this.authService.logout(userId);
    return true;
  }
}
