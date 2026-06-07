import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { DevicesModule } from './devices/devices.module';
import { RatingsModule } from './ratings/ratings.module';
import { FabricModule } from './fabric/fabric.module';
import { NodesModule } from './nodes/nodes.module';
import { AuditModule } from './audit/audit.module';

const dbUrl = process.env.DATABASE_URL || '';

@Module({
  imports: [
    TypeOrmModule.forRoot(
      dbUrl.startsWith('postgresql://')
        ? {
            type: 'postgres',
            url: dbUrl,
            entities: [__dirname + '/**/*.entity{.ts,.js}'],
            synchronize: true,
            logging: false,
          }
        : {
            type: 'sqljs',
            autoSave: true,
            location: 'anonscore.sqlite',
            entities: [__dirname + '/**/*.entity{.ts,.js}'],
            synchronize: true,
            logging: false,
          },
    ),
    AuthModule,
    UsersModule,
    DevicesModule,
    RatingsModule,
    FabricModule,
    NodesModule,
    AuditModule,
  ],
})
export class AppModule {}
