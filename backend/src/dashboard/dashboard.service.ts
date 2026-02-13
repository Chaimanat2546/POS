import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Sale } from '../sale/sale.entity';
import { Payment } from '../sale/payment.entity';
import { SaleItem } from '../sale/sale-item.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Sale) private saleRepo: Repository<Sale>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    @InjectRepository(SaleItem) private saleItemRepo: Repository<SaleItem>,
  ) {}

  async getSummary() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const [todayData, monthData, yearData, topProducts] = await Promise.all([
      this.getSalesInRange(todayStart, todayEnd),
      this.getSalesInRange(monthStart, todayEnd),
      this.getSalesInRange(yearStart, todayEnd),
      this.getTopProducts(5),
    ]);

    return {
      today: todayData,
      month: monthData,
      year: yearData,
      topProducts,
    };
  }

  private async getSalesInRange(start: Date, end: Date) {
    const result = await this.saleRepo
      .createQueryBuilder('s')
      .leftJoin('s.payment', 'p')
      .where('s.created_at BETWEEN :start AND :end', { start, end })
      .select([
        'COUNT(s.id) as transactions',
        'COALESCE(SUM(s.total_amount), 0) as total_sales',
        "COALESCE(SUM(CASE WHEN p.method = 'CASH' THEN s.total_amount ELSE 0 END), 0) as cash_sales",
        "COALESCE(SUM(CASE WHEN p.method = 'PROMPTPAY' THEN s.total_amount ELSE 0 END), 0) as promptpay_sales",
      ])
      .getRawOne();

    return {
      transactions: parseInt(result?.transactions || '0'),
      total_sales: parseFloat(result?.total_sales || '0'),
      cash_sales: parseFloat(result?.cash_sales || '0'),
      promptpay_sales: parseFloat(result?.promptpay_sales || '0'),
    };
  }

  async getDailySales(date: string) {
    const start = new Date(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const sales = await this.getSalesInRange(start, end);

    // Hourly breakdown
    const hourly = await this.saleRepo
      .createQueryBuilder('s')
      .where('s.created_at BETWEEN :start AND :end', { start, end })
      .select([
        'EXTRACT(HOUR FROM s.created_at) as hour',
        'COUNT(s.id) as transactions',
        'COALESCE(SUM(s.total_amount), 0) as amount',
      ])
      .groupBy('EXTRACT(HOUR FROM s.created_at)')
      .orderBy('hour', 'ASC')
      .getRawMany();

    return { date, ...sales, hourly };
  }

  async getMonthlySales(year: number, month: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const daily = await this.saleRepo
      .createQueryBuilder('s')
      .where('s.created_at BETWEEN :start AND :end', { start, end })
      .select([
        'EXTRACT(DAY FROM s.created_at) as day',
        'COUNT(s.id) as transactions',
        'COALESCE(SUM(s.total_amount), 0) as amount',
      ])
      .groupBy('EXTRACT(DAY FROM s.created_at)')
      .orderBy('day', 'ASC')
      .getRawMany();

    const total = await this.getSalesInRange(start, end);

    return { year, month, ...total, daily };
  }

  async getYearlySales(year: number) {
    const start = new Date(year, 0, 1);
    const end = new Date(year + 1, 0, 1);

    const monthly = await this.saleRepo
      .createQueryBuilder('s')
      .where('s.created_at BETWEEN :start AND :end', { start, end })
      .select([
        'EXTRACT(MONTH FROM s.created_at) as month',
        'COUNT(s.id) as transactions',
        'COALESCE(SUM(s.total_amount), 0) as amount',
      ])
      .groupBy('EXTRACT(MONTH FROM s.created_at)')
      .orderBy('month', 'ASC')
      .getRawMany();

    const total = await this.getSalesInRange(start, end);

    return { year, ...total, monthly };
  }

  private async getTopProducts(limit: number) {
    return this.saleItemRepo
      .createQueryBuilder('si')
      .innerJoin('si.product', 'p')
      .select([
        'p.id as id',
        'p.name as name',
        'p.barcode as barcode',
        'SUM(si.quantity) as total_quantity',
        'SUM(si.total_price) as total_revenue',
      ])
      .groupBy('p.id')
      .addGroupBy('p.name')
      .addGroupBy('p.barcode')
      .orderBy('total_quantity', 'DESC')
      .limit(limit)
      .getRawMany();
  }
}
