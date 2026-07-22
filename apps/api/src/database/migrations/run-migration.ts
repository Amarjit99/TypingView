import { PrismaClient } from '@typingmaster/database';
import * as fs from 'fs';
import * as path from 'path';

async function runMigrations() {
  const prisma = new PrismaClient();

  try {
    const migrationsDir = __dirname;
    const files = fs.readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf-8');
      console.log(`Running migration: ${file}`);

      const statements = sql
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      for (const statement of statements) {
        await prisma.$executeRawUnsafe(statement + ';');
      }

      console.log(`Migration completed: ${file}`);
    }

    console.log('All migrations ran successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runMigrations();
