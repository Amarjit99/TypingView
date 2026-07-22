import { Injectable, Inject } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { tsvectorConfig, buildTsVectorExpression, buildTsQuery } from './utils/fts.util';

@Injectable()
export class SearchService {
  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async search(query: string, filters: {
    type?: string;
    limit?: number;
    offset?: number;
    difficulty?: string;
    genre?: string;
    category?: string;
  }) {
    const limit = Math.min(filters.limit || 20, 50);
    const offset = filters.offset || 0;
    const types = filters.type ? filters.type.split(',') : ['users', 'lessons', 'courses', 'stories'];
    const tsquery = buildTsQuery(query);

    const results: Record<string, any[]> = {};
    let total = 0;

    if (tsquery) {
      const promises = types.map((type) => this.searchByType(type, tsquery, query, limit, offset, filters));
      const typeResults = await Promise.all(promises);

      for (let i = 0; i < types.length; i++) {
        const type = types[i];
        results[type] = typeResults[i].items;
        total += typeResults[i].total;
      }
    } else {
      for (const type of types) {
        const result = await this.fallbackSearch(type, query, limit, offset, filters);
        results[type] = result.items;
        total += result.total;
      }
    }

    return { query, results, total, limit, offset };
  }

  private async searchByType(type: string, tsquery: string, rawQuery: string, limit: number, offset: number, filters: any) {
    const config = tsvectorConfig[type];
    if (!config) return { items: [], total: 0 };

    const tsvectorExpr = buildTsVectorExpression(config.fields);
    const rankExpr = `ts_rank(${tsvectorExpr}, to_tsquery('english', ${this.escapeLiteral(tsquery)}))`;
    const headlineExpr = `ts_headline('english', ${config.fields.join(` || ' ' || `)}, to_tsquery('english', ${this.escapeLiteral(tsquery)}), 'MaxWords=40, MinWords=15, StartSel=<mark>, StopSel=</mark>')`;

    const conditions = [`${tsvectorExpr} @@ to_tsquery('english', ${this.escapeLiteral(tsquery)})`];
    if (type === 'lessons' || type === 'courses' || type === 'stories') {
      conditions.push(`${config.table}."isPublished" = true`);
    }
    if (type === 'users') {
      conditions.push(`${config.table}."deletedAt" IS NULL`);
    }

    if (filters.difficulty) {
      conditions.push(`${config.table}."difficulty" = ${this.escapeLiteral(filters.difficulty)}`);
    }
    if (filters.genre && (type === 'lessons' || type === 'stories')) {
      const col = type === 'lessons' ? '"type"' : '"genre"';
      conditions.push(`${config.table}.${col} = ${this.escapeLiteral(filters.genre)}`);
    }
    if (filters.category && type === 'courses') {
      conditions.push(`${config.table}."category" = ${this.escapeLiteral(filters.category)}`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await this.prisma.$queryRawUnsafe<{ count: bigint }[]>(
      `SELECT COUNT(*) as count FROM ${config.table} WHERE ${whereClause}`,
    );
    const total = Number(countResult[0].count);

    const items = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT ${config.table}.*, ${rankExpr} as rank, ${headlineExpr} as headline FROM ${config.table} WHERE ${whereClause} ORDER BY rank DESC LIMIT ${limit} OFFSET ${offset}`,
    );

    return { items: items.map((i) => ({ ...i, _type: type })), total };
  }

  private async fallbackSearch(type: string, query: string, limit: number, offset: number, filters: any) {
    switch (type) {
      case 'users': return this.searchUsers(query, filters);
      case 'lessons': return this.searchLessons(query, filters);
      case 'courses': return this.searchCourses(query, filters);
      case 'stories': return this.searchStories(query, filters);
      default: return { items: [], total: 0 };
    }
  }

  async searchUsers(query: string, filters: { limit?: number; offset?: number } = {}) {
    const limit = Math.min(filters.limit || 20, 50);
    const offset = filters.offset || 0;
    const where = {
      deletedAt: null,
      OR: [
        { username: { contains: query, mode: 'insensitive' as const } },
        { displayName: { contains: query, mode: 'insensitive' as const } },
        { bio: { contains: query, mode: 'insensitive' as const } },
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true, level: true, xp: true },
        skip: offset,
        take: limit,
        orderBy: { level: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total, limit, offset };
  }

  async searchLessons(query: string, filters: { difficulty?: string; type?: string; limit?: number; offset?: number } = {}) {
    const limit = Math.min(filters.limit || 20, 50);
    const offset = filters.offset || 0;
    const where: any = { isPublished: true, deletedAt: null, OR: [{ title: { contains: query, mode: 'insensitive' as const } }, { description: { contains: query, mode: 'insensitive' as const } }] };
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.type) where.type = filters.type;

    const [items, total] = await Promise.all([
      this.prisma.lesson.findMany({ where, skip: offset, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.lesson.count({ where }),
    ]);

    return { items, total, limit, offset };
  }

  async searchCourses(query: string, filters: { difficulty?: string; category?: string; limit?: number; offset?: number } = {}) {
    const limit = Math.min(filters.limit || 20, 50);
    const offset = filters.offset || 0;
    const where: any = { isPublished: true, deletedAt: null, OR: [{ title: { contains: query, mode: 'insensitive' as const } }, { description: { contains: query, mode: 'insensitive' as const } }] };
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.category) where.category = filters.category;

    const [items, total] = await Promise.all([
      this.prisma.course.findMany({ where, skip: offset, take: limit, orderBy: { order: 'asc' } }),
      this.prisma.course.count({ where }),
    ]);

    return { items, total, limit, offset };
  }

  async searchStories(query: string, filters: { difficulty?: string; genre?: string; limit?: number; offset?: number } = {}) {
    const limit = Math.min(filters.limit || 20, 50);
    const offset = filters.offset || 0;
    const where: any = { isPublished: true, deletedAt: null, OR: [{ title: { contains: query, mode: 'insensitive' as const } }, { description: { contains: query, mode: 'insensitive' as const } }] };
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.genre) where.genre = filters.genre;

    const [items, total] = await Promise.all([
      this.prisma.story.findMany({ where, skip: offset, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.story.count({ where }),
    ]);

    return { items, total, limit, offset };
  }

  private escapeLiteral(str: string): string {
    return `'${str.replace(/'/g, "''")}'`;
  }
}
