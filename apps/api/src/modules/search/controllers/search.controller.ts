import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SearchService } from '../search.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Full-text search across users, lessons, courses, stories' })
  @ApiQuery({ name: 'q', required: true, type: String })
  @ApiQuery({ name: 'type', required: false, type: String, description: 'Comma-separated: users,lessons,courses,stories' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'difficulty', required: false, type: String })
  @ApiQuery({ name: 'genre', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  search(
    @Query('q') q: string,
    @Query('type') type?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('difficulty') difficulty?: string,
    @Query('genre') genre?: string,
    @Query('category') category?: string,
  ) {
    return this.searchService.search(q, {
      type,
      limit: limit ? +limit : undefined,
      offset: offset ? +offset : undefined,
      difficulty,
      genre,
      category,
    });
  }

  @Get('users')
  @Public()
  @ApiOperation({ summary: 'Search users' })
  @ApiQuery({ name: 'q', required: true, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  searchUsers(
    @Query('q') q: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.searchService.searchUsers(q, { limit: limit ? +limit : undefined, offset: offset ? +offset : undefined });
  }

  @Get('lessons')
  @Public()
  @ApiOperation({ summary: 'Search lessons' })
  @ApiQuery({ name: 'q', required: true, type: String })
  @ApiQuery({ name: 'difficulty', required: false, type: String })
  @ApiQuery({ name: 'type', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  searchLessons(
    @Query('q') q: string,
    @Query('difficulty') difficulty?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.searchService.searchLessons(q, {
      difficulty,
      type,
      limit: limit ? +limit : undefined,
      offset: offset ? +offset : undefined,
    });
  }

  @Get('courses')
  @Public()
  @ApiOperation({ summary: 'Search courses' })
  @ApiQuery({ name: 'q', required: true, type: String })
  @ApiQuery({ name: 'difficulty', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  searchCourses(
    @Query('q') q: string,
    @Query('difficulty') difficulty?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.searchService.searchCourses(q, {
      difficulty,
      category,
      limit: limit ? +limit : undefined,
      offset: offset ? +offset : undefined,
    });
  }

  @Get('stories')
  @Public()
  @ApiOperation({ summary: 'Search stories' })
  @ApiQuery({ name: 'q', required: true, type: String })
  @ApiQuery({ name: 'difficulty', required: false, type: String })
  @ApiQuery({ name: 'genre', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  searchStories(
    @Query('q') q: string,
    @Query('difficulty') difficulty?: string,
    @Query('genre') genre?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.searchService.searchStories(q, {
      difficulty,
      genre,
      limit: limit ? +limit : undefined,
      offset: offset ? +offset : undefined,
    });
  }
}
