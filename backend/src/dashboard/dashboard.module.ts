import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from '../sale/sale.entity';
import { SaleItem } from '../sale/sale-item.entity';
import { Payment } from '../sale/payment.entity';
import { Product } from '../product/product.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Sale, SaleItem, Payment, Product])],
  providers: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}
