import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shift, ShiftStatus } from './shift.entity';
import { Sale } from '../sale/sale.entity';
import { Payment } from '../sale/payment.entity';
import { PaymentMethod } from '../sale/payment.entity';

@Injectable()
export class ShiftService {
  constructor(
    @InjectRepository(Shift) private shiftRepo: Repository<Shift>,
    @InjectRepository(Sale) private saleRepo: Repository<Sale>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
  ) {}

  async openShift(userId: number, openingCash: number): Promise<Shift> {
    const existingOpen = await this.shiftRepo.findOne({
      where: { user_id: userId, status: ShiftStatus.OPEN },
    });
    if (existingOpen) {
      throw new BadRequestException('You already have an open shift');
    }

    const shift = this.shiftRepo.create({
      user_id: userId,
      opening_cash: openingCash,
      status: ShiftStatus.OPEN,
    });
    return this.shiftRepo.save(shift);
  }

  async closeShift(shiftId: number, closingCash: number): Promise<Shift> {
    const shift = await this.shiftRepo.findOne({ where: { id: shiftId } });
    if (!shift) throw new NotFoundException('Shift not found');
    if (shift.status === ShiftStatus.CLOSED) {
      throw new BadRequestException('Shift is already closed');
    }

    // Calculate expected cash: opening + cash sales in this shift
    const cashSales = await this.paymentRepo
      .createQueryBuilder('p')
      .innerJoin('p.sale', 's')
      .where('s.shift_id = :shiftId', { shiftId })
      .andWhere('p.method = :method', { method: PaymentMethod.CASH })
      .select('COALESCE(SUM(p.amount_paid - p.change_amount), 0)', 'total')
      .getRawOne();

    const cashSalesTotal = parseFloat(cashSales?.total || '0');
    const expectedCash = Number(shift.opening_cash) + cashSalesTotal;
    const cashDifference = closingCash - expectedCash;

    shift.closing_cash = closingCash;
    shift.expected_cash = expectedCash;
    shift.cash_difference = cashDifference;
    shift.status = ShiftStatus.CLOSED;
    shift.closed_at = new Date();

    return this.shiftRepo.save(shift);
  }

  async getCurrentShift(userId: number): Promise<Shift | null> {
    return this.shiftRepo.findOne({
      where: { user_id: userId, status: ShiftStatus.OPEN },
      relations: ['user'],
    });
  }

  async getShiftById(id: number): Promise<Shift | null> {
    return this.shiftRepo.findOne({
      where: { id },
      relations: ['user', 'sales'],
    });
  }

  async getAllShifts(): Promise<Shift[]> {
    return this.shiftRepo.find({
      relations: ['user'],
      order: { opened_at: 'DESC' },
    });
  }

  async getShiftSummary(shiftId: number) {
    const shift = await this.getShiftById(shiftId);
    if (!shift) throw new NotFoundException('Shift not found');

    const salesData = await this.saleRepo
      .createQueryBuilder('s')
      .innerJoin('s.payment', 'p')
      .where('s.shift_id = :shiftId', { shiftId })
      .select([
        'COUNT(s.id) as total_transactions',
        'COALESCE(SUM(s.total_amount), 0) as total_sales',
        'COALESCE(SUM(CASE WHEN p.method = \'CASH\' THEN s.total_amount ELSE 0 END), 0) as cash_sales',
        'COALESCE(SUM(CASE WHEN p.method = \'PROMPTPAY\' THEN s.total_amount ELSE 0 END), 0) as promptpay_sales',
      ])
      .getRawOne();

    return {
      shift,
      summary: {
        total_transactions: parseInt(salesData?.total_transactions || '0'),
        total_sales: parseFloat(salesData?.total_sales || '0'),
        cash_sales: parseFloat(salesData?.cash_sales || '0'),
        promptpay_sales: parseFloat(salesData?.promptpay_sales || '0'),
      },
    };
  }
}
