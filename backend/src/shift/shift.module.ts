import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Shift } from './shift.entity';
import { ShiftService } from './shift.service';
import { ShiftController } from './shift.controller';
import { Sale } from '../sale/sale.entity';
import { Payment } from '../sale/payment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Shift, Sale, Payment])],
  providers: [ShiftService],
  controllers: [ShiftController],
  exports: [ShiftService],
})
export class ShiftModule {}
