import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { Sale } from './sale.entity';

export enum PaymentMethod {
  CASH = 'CASH',
  PROMPTPAY = 'PROMPTPAY',
}

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  sale_id: number;

  @OneToOne(() => Sale, (sale) => sale.payment)
  @JoinColumn({ name: 'sale_id' })
  sale: Sale;

  @Column({ type: 'enum', enum: PaymentMethod })
  method: PaymentMethod;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount_paid: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  change_amount: number;

  @Column({ nullable: true })
  promptpay_ref: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  paid_at: Date;
}
