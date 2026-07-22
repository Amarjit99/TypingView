import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new course' })
  create(@Body() input: any) {
    return this.coursesService.create(input);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all published courses' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('difficulty') difficulty?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.coursesService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      difficulty,
      category,
      search,
    });
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get course by ID' })
  findById(@Param('id') id: string) {
    return this.coursesService.findById(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update course' })
  update(@Param('id') id: string, @Body() input: any) {
    return this.coursesService.update(id, input);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft delete course' })
  remove(@Param('id') id: string) {
    return this.coursesService.remove(id);
  }

  @Post(':courseId/lessons')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add lesson to course' })
  addLesson(@Param('courseId') courseId: string, @Body() input: any) {
    return this.coursesService.addLesson(courseId, input);
  }

  @Get(':courseId/lessons')
  @Public()
  @ApiOperation({ summary: 'Get all lessons in a course' })
  getLessons(@Param('courseId') courseId: string) {
    return this.coursesService.getLessons(courseId);
  }

  @Put(':courseId/lessons/:lessonId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a course lesson' })
  updateLesson(@Param('courseId') courseId: string, @Param('lessonId') lessonId: string, @Body() input: any) {
    return this.coursesService.updateLesson(courseId, lessonId, input);
  }

  @Delete(':courseId/lessons/:lessonId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a course lesson' })
  removeLesson(@Param('courseId') courseId: string, @Param('lessonId') lessonId: string) {
    return this.coursesService.removeLesson(courseId, lessonId);
  }

  @Post(':courseId/enroll')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enroll in a course' })
  enroll(@CurrentUser('id') userId: string, @Param('courseId') courseId: string) {
    return this.coursesService.enroll(userId, courseId);
  }

  @Get(':courseId/enrollment')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get enrollment for current user' })
  getEnrollment(@CurrentUser('id') userId: string, @Param('courseId') courseId: string) {
    return this.coursesService.getEnrollment(userId, courseId);
  }

  @Get('me/enrollments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all enrollments for current user' })
  getUserEnrollments(@CurrentUser('id') userId: string) {
    return this.coursesService.getUserEnrollments(userId);
  }

  @Patch(':courseId/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update course progress' })
  updateProgress(
    @CurrentUser('id') userId: string,
    @Param('courseId') courseId: string,
    @Body('lessonIndex') lessonIndex: number,
  ) {
    return this.coursesService.updateProgress(userId, courseId, lessonIndex);
  }
}
