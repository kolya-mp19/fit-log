import { Module, type FactoryProvider } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

export function providePrismaRepository<T>(Repository: new (prisma: PrismaService) => T): FactoryProvider<T> {
  return {
    provide: Repository,
    inject: [PrismaService],
    useFactory: (prisma: PrismaService) => new Repository(prisma),
  };
}

@Module({
  providers: [{ provide: PrismaService, useFactory: () => new PrismaService() }],
  exports: [PrismaService],
})
export class DatabaseModule {}
