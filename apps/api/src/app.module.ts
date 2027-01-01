import { Module } from '@nestjs/common';
import { CoreModule } from './core/core.module.js';
import { AccountsModule } from './modules/accounts/index.js';
import { AuditLogModule } from './modules/audit-log/index.js';
import { AuthModule } from './modules/auth/index.js';
import { BookingsModule } from './modules/bookings/index.js';
import { FloorPlanModule } from './modules/floor-plan/index.js';
import { PriceListModule } from './modules/price-list/index.js';
import { SecurityLogModule } from './modules/security-log/index.js';

@Module({
  imports: [
    CoreModule,
    AccountsModule,
    AuthModule,
    AuditLogModule,
    BookingsModule,
    FloorPlanModule,
    PriceListModule,
    SecurityLogModule,
  ],
})
export class AppModule {}
