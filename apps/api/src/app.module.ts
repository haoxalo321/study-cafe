import { Module } from '@nestjs/common';
import { createDatabase, DATABASE } from './database.js';
import { ProbeController } from './probe.controller.js';

@Module({
  controllers: [ProbeController],
  providers: [{ provide: DATABASE, useFactory: createDatabase }],
})
export class AppModule {}
