import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from './sale.entity';
import { SaleItem } from './sale-item.entity';
import { Payment } from './payment.entity';
import { SaleService } from './sale.service';
import { SaleController } from './sale.controller';
import { PromptPayService } from './promptpay.service';
import { ProductModule } from '../product/product.module';
import { ShiftModule } from '../shift/shift.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sale, SaleItem, Payment]),
    ProductModule,
    ShiftModule,
    SettingsModule,
  ],
  providers: [SaleService, PromptPayService],
  controllers: [SaleController],
  exports: [SaleService],
})
export class SaleModule {}
