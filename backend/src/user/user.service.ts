import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { Shift } from '../shift/shift.entity';
import { Payment } from '../sale/payment.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(Shift)
    private shiftRepo: Repository<Shift>,
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,
  ) {}

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username } });
  }

  async findById(id: number): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.userRepo.create(data);
    return this.userRepo.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.userRepo.find({ select: ['id', 'username', 'email', 'full_name', 'role', 'is_active', 'created_at'] });
  }

  async update(id: number, data: Partial<User>): Promise<User> {
    await this.userRepo.update(id, data);
    return this.findById(id) as Promise<User>;
  }

  async getUserShiftHistory(userId: number) {
    const shifts = await this.shiftRepo.find({
      where: { user_id: userId },
      order: { opened_at: 'DESC' },
    });

    const result = [];
    for (const shift of shifts) {
      const salesData = await this.paymentRepo
        .createQueryBuilder('p')
        .innerJoin('p.sale', 's')
        .where('s.shift_id = :shiftId', { shiftId: shift.id })
        .select([
          'COUNT(s.id) as transactions',
          'COALESCE(SUM(s.total_amount), 0) as total_sales',
          "COALESCE(SUM(CASE WHEN p.method = 'CASH' THEN s.total_amount ELSE 0 END), 0) as cash_sales",
          "COALESCE(SUM(CASE WHEN p.method = 'PROMPTPAY' THEN s.total_amount ELSE 0 END), 0) as promptpay_sales",
        ])
        .getRawOne();

      result.push({
        ...shift,
        summary: {
          transactions: parseInt(salesData?.transactions || '0'),
          total_sales: parseFloat(salesData?.total_sales || '0'),
          cash_sales: parseFloat(salesData?.cash_sales || '0'),
          promptpay_sales: parseFloat(salesData?.promptpay_sales || '0'),
        },
      });
    }
    return result;
  }
}
