import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, OneToOne, JoinColumn } from 'typeorm';
import { User } from '../user/user.entity';
import { Shift } from '../shift/shift.entity';
import { SaleItem } from './sale-item.entity';
import { Payment } from './payment.entity';

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  receipt_no: string;

  @Column()
  shift_id: number;

  @Column()
  user_id: number;

  @ManyToOne(() => Shift, (shift) => shift.sales)
  @JoinColumn({ name: 'shift_id' })
  shift: Shift;

  @ManyToOne(() => User, (user) => user.sales)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total_amount: number;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => SaleItem, (item) => item.sale, { cascade: true })
  items: SaleItem[];

  @OneToOne(() => Payment, (payment) => payment.sale, { cascade: true })
  payment: Payment;
}
