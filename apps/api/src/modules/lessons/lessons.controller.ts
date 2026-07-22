import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LessonsService } from './lessons.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Lessons')
@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new lesson' })
  create(@Body() input: any) {
    return this.lessonsService.create(input);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all published lessons' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('type') type?: string,
    @Query('difficulty') difficulty?: string,
    @Query('search') search?: string,
    @Query('tag') tag?: string,
    @Query('focusKey') focusKey?: string,
  ) {
    return this.lessonsService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      type,
      difficulty,
      search,
      tag,
      focusKey,
    });
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get lesson by ID' })
  findById(@Param('id') id: string) {
    return this.lessonsService.findById(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update lesson' })
  update(@Param('id') id: string, @Body() input: any) {
    return this.lessonsService.update(id, input);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft delete lesson' })
  remove(@Param('id') id: string) {
    return this.lessonsService.remove(id);
  }

  @Get(':id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get lesson progress for current user' })
  getProgress(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.lessonsService.getProgress(userId, id);
  }

  @Get('me/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all lesson progress for current user' })
  getUserProgress(@CurrentUser('id') userId: string) {
    return this.lessonsService.getUserProgress(userId);
  }

  @Post(':id/attempts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record a lesson attempt' })
  recordAttempt(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { wpm: number; accuracy: number; timeSeconds: number; errors: number },
  ) {
    return this.lessonsService.recordAttempt(userId, id, body);
  }

  @Get(':id/next')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the next lesson' })
  getNextLesson(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.lessonsService.getNextLesson(userId, id);
  }
}
