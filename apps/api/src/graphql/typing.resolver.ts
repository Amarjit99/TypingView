import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../common/guards/gql-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TypingService } from '../modules/typing/typing.service';
import { SubmitTypingResultInput } from '@typingmaster/validation';
import {
  TypingResult,
  TypingText,
  WeakKey,
  WeakFinger,
  PaginatedResult,
} from '@typingmaster/types';
import { LessonType, Difficulty } from '@typingmaster/types';

@Resolver()
@UseGuards(GqlAuthGuard)
export class TypingResolver {
  constructor(private readonly typingService: TypingService) {}

  @Query(() => TypingStats)
  async typingStats(@CurrentUser('id') userId: string) {
    return this.typingService.getStats(userId);
  }

  @Query(() => PaginatedResult)
  async typingHistory(
    @CurrentUser('id') userId: string,
    @Args('page', { nullable: true }) page?: number,
    @Args('limit', { nullable: true }) limit?: number,
    @Args('lessonType', { nullable: true }) lessonType?: LessonType,
    @Args('difficulty', { nullable: true }) difficulty?: Difficulty,
    @Args('startDate', { nullable: true }) startDate?: string,
    @Args('endDate', { nullable: true }) endDate?: string,
    @Args('sort', { nullable: true }) sort?: string,
    @Args('order', { nullable: true }) order?: 'asc' | 'desc',
  ) {
    return this.typingService.getHistory(userId, {
      page,
      limit,
      lessonType,
      difficulty,
      startDate,
      endDate,
      sort,
      order,
    });
  }

  @Query(() => [TypingText])
  async typingText(
    @Args('type', { nullable: true }) type?: LessonType,
    @Args('difficulty', { nullable: true }) difficulty?: Difficulty,
    @Args('language', { nullable: true }) language?: string,
    @Args('limit', { nullable: true }) limit?: number,
  ) {
    return this.typingService.getTypingText({ type, difficulty, language, limit });
  }

  @Query(() => [WeakKey])
  async weakKeys(@CurrentUser('id') userId: string) {
    return this.typingService.getWeakKeys(userId);
  }

  @Query(() => [WeakFinger])
  async weakFingers(@CurrentUser('id') userId: string) {
    return this.typingService.getWeakFingers(userId);
  }

  @Mutation(() => TypingResult)
  async submitTypingResult(
    @CurrentUser('id') userId: string,
    @Args('input') input: SubmitTypingResultInput,
  ) {
    return this.typingService.submitResult(userId, input);
  }
}

interface TypingStats {
  totalTests: number;
  totalTimeTyped: number;
  totalCharsTyped: number;
  averageWpm: number;
  averageAccuracy: number;
  bestWpm: number;
  bestAccuracy: number;
  averageConsistency: number;
  wpmHistory: { date: string; wpm: number }[];
  accuracyHistory: { date: string; accuracy: number }[];
  typeDistribution: Record<string, number>;
  difficultyDistribution: Record<string, number>;
}
