import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ContentService } from './content.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Content')
@Public()
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('home')
  @ApiOperation({ summary: 'Get homepage featured content' })
  getHomePage() {
    return this.contentService.getHomePage();
  }

  @Get('lessons/featured')
  @ApiOperation({ summary: 'Get featured lessons' })
  getFeaturedLessons(@Query('limit') limit?: string) {
    return this.contentService.getFeaturedLessons(limit ? +limit : 10);
  }

  @Get('lessons/trending')
  @ApiOperation({ summary: 'Get trending lessons' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getTrendingLessons(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.contentService.getTrendingLessons(page ? +page : 1, limit ? +limit : 20);
  }

  @Get('lessons/type/:type')
  @ApiOperation({ summary: 'Get lessons by type' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getLessonsByType(
    @Param('type') type: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.contentService.getLessonsByType(type, page ? +page : 1, limit ? +limit : 20);
  }

  @Get('lessons/difficulty/:difficulty')
  @ApiOperation({ summary: 'Get lessons by difficulty' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getLessonsByDifficulty(
    @Param('difficulty') difficulty: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.contentService.getLessonsByDifficulty(difficulty, page ? +page : 1, limit ? +limit : 20);
  }

  @Get('stories/featured')
  @ApiOperation({ summary: 'Get featured stories' })
  getFeaturedStories(@Query('limit') limit?: string) {
    return this.contentService.getFeaturedStories(limit ? +limit : 10);
  }

  @Get('stories/genre/:genre')
  @ApiOperation({ summary: 'Get stories by genre' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getStoriesByGenre(
    @Param('genre') genre: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.contentService.getStoriesByGenre(genre, page ? +page : 1, limit ? +limit : 20);
  }

  @Get('courses/featured')
  @ApiOperation({ summary: 'Get featured courses' })
  getFeaturedCourses(@Query('limit') limit?: string) {
    return this.contentService.getFeaturedCourses(limit ? +limit : 10);
  }

  @Get('courses/category/:category')
  @ApiOperation({ summary: 'Get courses by category' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getCoursesByCategory(
    @Param('category') category: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.contentService.getCoursesByCategory(category, page ? +page : 1, limit ? +limit : 20);
  }
}
