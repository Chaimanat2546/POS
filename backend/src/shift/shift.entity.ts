import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { User } from '../user/user.entity';
import { Sale } from '../sale/sale.entity';

export enum ShiftStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
}

@Entity('shifts')
export class Shift {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @ManyToOne(() => User, (user) => user.shifts)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  opening_cash: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  closing_cash: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  expected_cash: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  cash_difference: number;

  @Column({ type: 'enum', enum: ShiftStatus, default: ShiftStatus.OPEN })
  status: ShiftStatus;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  opened_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  closed_at: Date;

  @OneToMany(() => Sale, (sale) => sale.shift)
  sales: Sale[];
}
