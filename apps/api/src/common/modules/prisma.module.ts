import { Global, Module } from '@nestjs/common';
import { prisma, PrismaClient } from '@typingmaster/database';

export const PRISMA_CLIENT = 'PRISMA_CLIENT';

export const PrismaClientProvider = {
  provide: PRISMA_CLIENT,
  useFactory: () => prisma,
};

@Global()
@Module({
  providers: [PrismaClientProvider],
  exports: [PRISMA_CLIENT],
})
export class PrismaModule {}
