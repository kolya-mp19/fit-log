import { Module, type FactoryProvider } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

export function providePrismaRepository<T, Dependencies extends unknown[]>(
  Repository: new (prisma: PrismaService, ...dependencies: Dependencies) => T,
  ...dependencies: Dependencies
): FactoryProvider<T> {
  return {
    provide: Repository,
    inject: [PrismaService],
    useFactory: (prisma: PrismaService) => new Repository(prisma, ...dependencies),
  };
}

@Module({
  providers: [{ provide: PrismaService, useFactory: () => new PrismaService() }],
  exports: [PrismaService],
})
export class DatabaseModule {}
