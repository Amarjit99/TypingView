export const searchableFields: Record<string, string[]> = {
  users: ['username', 'displayName', 'bio'],
  lessons: ['title', 'description', 'content'],
  courses: ['title', 'description'],
  stories: ['title', 'description', 'content'],
};

export const tsvectorConfig: Record<string, { table: string; fields: string[]; alias: string }> = {
  users: {
    table: '"User"',
    fields: ['coalesce("username", \'\')', 'coalesce("displayName", \'\')', 'coalesce("bio", \'\')'],
    alias: 'user',
  },
  lessons: {
    table: '"Lesson"',
    fields: ['coalesce("title", \'\')', 'coalesce("description", \'\')', 'coalesce("content", \'\')'],
    alias: 'lesson',
  },
  courses: {
    table: '"Course"',
    fields: ['coalesce("title", \'\')', 'coalesce("description", \'\')'],
    alias: 'course',
  },
  stories: {
    table: '"Story"',
    fields: ['coalesce("title", \'\')', 'coalesce("description", \'\')', 'coalesce("content", \'\')'],
    alias: 'story',
  },
};

export function buildTsQuery(searchTerm: string): string {
  const sanitized = searchTerm
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!sanitized) return '';

  const terms = sanitized.split(/\s+/).filter(Boolean);
  return terms.map((t) => `${t}:*`).join(' & ');
}

export function buildTsVectorExpression(fields: string[]): string {
  const concatenated = fields.join(` || ' ' || `);
  return `to_tsvector('english', ${concatenated})`;
}

export function buildTsQueryExpression(tsquery: string): string {
  return `plainto_tsquery('english', ${escapeLiteral(tsquery)})`;
}

export function buildHeadlineExpression(fields: string[], query: string, entity: string): string {
  const concatenated = fields.join(` || ' ' || `);
  return `ts_headline('english', ${concatenated}, plainto_tsquery('english', ${escapeLiteral(query)}), 'MaxWords=50, MinWords=20, StartSel=<mark>, StopSel=</mark>') as ${entity}_headline`;
}

export function buildRankExpression(fields: string[], query: string): string {
  const tsvector = buildTsVectorExpression(fields);
  return `ts_rank(${tsvector}, plainto_tsquery('english', ${escapeLiteral(query)}))`;
}

function escapeLiteral(str: string): string {
  return `'${str.replace(/'/g, "''")}'`;
}
