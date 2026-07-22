import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { CreateCourseInput, CreateCourseLessonInput } from '@typingmaster/validation';
import { Course, CourseLesson, CourseEnrollment } from '@typingmaster/types';

@Injectable()
export class CoursesService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async create(input: CreateCourseInput): Promise<Course> {
    return this.prisma.course.create({
      data: {
        title: input.title,
        description: input.description,
        difficulty: input.difficulty,
        category: input.category,
        thumbnailUrl: input.thumbnailUrl,
        estimatedHours: input.estimatedHours,
        tags: input.tags,
        prerequisites: input.prerequisites ?? [],
        learningObjectives: input.learningObjectives,
      },
    }) as unknown as Course;
  }

  async findAll(params: { page?: number; limit?: number; difficulty?: string; category?: string; search?: string }) {
    const page = params.page || 1;
    const limit = params.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { deletedAt: null, isPublished: true };
    if (params.difficulty) where.difficulty = params.difficulty;
    if (params.category) where.category = params.category;
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.course.findMany({ where, skip, take: limit, orderBy: { order: 'asc' } }),
      this.prisma.course.count({ where }),
    ]);

    return {
      data: data as unknown as Course[],
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  async findById(id: string): Promise<Course> {
    const course = await this.prisma.course.findFirst({
      where: { id, deletedAt: null },
      include: {
        lessons: { orderBy: { order: 'asc' } },
      },
    });
    if (!course) throw new NotFoundException('Course not found');
    return course as unknown as Course;
  }

  async update(id: string, input: Partial<CreateCourseInput> & { isPublished?: boolean; order?: number }): Promise<Course> {
    const course = await this.prisma.course.findFirst({ where: { id, deletedAt: null } });
    if (!course) throw new NotFoundException('Course not found');
    return this.prisma.course.update({ where: { id }, data: input }) as unknown as Course;
  }

  async remove(id: string): Promise<void> {
    const course = await this.prisma.course.findFirst({ where: { id, deletedAt: null } });
    if (!course) throw new NotFoundException('Course not found');
    await this.prisma.course.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async addLesson(courseId: string, input: CreateCourseLessonInput): Promise<CourseLesson> {
    const course = await this.prisma.course.findFirst({ where: { id: courseId, deletedAt: null } });
    if (!course) throw new NotFoundException('Course not found');

    const existing = await this.prisma.courseLesson.findUnique({
      where: { courseId_order: { courseId, order: input.order } },
    });
    if (existing) throw new ConflictException('A lesson with this order already exists in the course');

    const lesson = await this.prisma.courseLesson.create({
      data: {
        courseId,
        title: input.title,
        description: input.description,
        order: input.order,
        difficulty: input.difficulty,
        content: input.content as any,
        xpReward: input.xpReward,
        coinReward: input.coinReward,
        requiredAccuracy: input.requiredAccuracy,
        requiredWpm: input.requiredWpm,
      },
    });

    await this.prisma.course.update({
      where: { id: courseId },
      data: { totalLessons: { increment: 1 } },
    });

    return lesson as unknown as CourseLesson;
  }

  async updateLesson(courseId: string, lessonId: string, input: Partial<CreateCourseLessonInput>): Promise<CourseLesson> {
    const lesson = await this.prisma.courseLesson.findFirst({ where: { id: lessonId, courseId } });
    if (!lesson) throw new NotFoundException('Course lesson not found');
    return this.prisma.courseLesson.update({ where: { id: lessonId }, data: input }) as unknown as CourseLesson;
  }

  async removeLesson(courseId: string, lessonId: string): Promise<void> {
    const lesson = await this.prisma.courseLesson.findFirst({ where: { id: lessonId, courseId } });
    if (!lesson) throw new NotFoundException('Course lesson not found');
    await this.prisma.courseLesson.delete({ where: { id: lessonId } });
    await this.prisma.course.update({
      where: { id: courseId },
      data: { totalLessons: { decrement: 1 } },
    });
  }

  async getLessons(courseId: string): Promise<CourseLesson[]> {
    const course = await this.prisma.course.findFirst({ where: { id: courseId, deletedAt: null } });
    if (!course) throw new NotFoundException('Course not found');
    return this.prisma.courseLesson.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
    }) as unknown as CourseLesson[];
  }

  async enroll(userId: string, courseId: string): Promise<CourseEnrollment> {
    const course = await this.prisma.course.findFirst({ where: { id: courseId, deletedAt: null, isPublished: true } });
    if (!course) throw new NotFoundException('Course not found');

    const existing = await this.prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) throw new ConflictException('Already enrolled in this course');

    return this.prisma.courseEnrollment.create({
      data: { userId, courseId },
      include: { course: true },
    }) as unknown as CourseEnrollment;
  }

  async getEnrollment(userId: string, courseId: string): Promise<CourseEnrollment> {
    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: { course: true },
    });
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    return enrollment as unknown as CourseEnrollment;
  }

  async getUserEnrollments(userId: string) {
    return this.prisma.courseEnrollment.findMany({
      where: { userId },
      include: { course: true },
      orderBy: { startedAt: 'desc' },
    }) as unknown as CourseEnrollment[];
  }

  async updateProgress(userId: string, courseId: string, lessonIndex: number): Promise<CourseEnrollment> {
    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: { course: { include: { lessons: { orderBy: { order: 'asc' } } } } },
    });
    if (!enrollment) throw new NotFoundException('Enrollment not found');

    const totalLessons = enrollment.course.lessons.length;
    const progress = totalLessons > 0 ? Math.round(((lessonIndex + 1) / totalLessons) * 100) : 100;
    const isCompleted = progress >= 100;

    return this.prisma.courseEnrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data: {
        currentLessonIndex: lessonIndex,
        progress,
        isCompleted,
        completedAt: isCompleted ? new Date() : undefined,
      },
      include: { course: true },
    }) as unknown as CourseEnrollment;
  }
}
