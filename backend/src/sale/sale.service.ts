import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Sale } from './sale.entity';
import { SaleItem } from './sale-item.entity';
import { Payment, PaymentMethod } from './payment.entity';
import { ProductService } from '../product/product.service';
import { ShiftService } from '../shift/shift.service';
import { PromptPayService } from './promptpay.service';
import { SettingsService } from '../settings/settings.service';

interface CreateSaleDto {
  shift_id: number;
  items: { product_id: number; quantity: number }[];
  payment_method: PaymentMethod;
  amount_paid: number;
  promptpay_ref?: string;
}

@Injectable()
export class SaleService {
  constructor(
    @InjectRepository(Sale) private saleRepo: Repository<Sale>,
    @InjectRepository(SaleItem) private saleItemRepo: Repository<SaleItem>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    private productService: ProductService,
    private shiftService: ShiftService,
    private promptPayService: PromptPayService,
    private settingsService: SettingsService,
    private dataSource: DataSource,
  ) {}

  async createSale(userId: number, dto: CreateSaleDto): Promise<Sale> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Generate receipt number
      const today = new Date();
      const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
      const count = await this.saleRepo.count();
      const receiptNo = `RCP-${dateStr}-${String(count + 1).padStart(4, '0')}`;

      // Calculate items and total
      let totalAmount = 0;
      const saleItems: Partial<SaleItem>[] = [];

      for (const item of dto.items) {
        const product = await this.productService.findById(item.product_id);
        if (!product) throw new BadRequestException(`Product ${item.product_id} not found`);
        if (product.stock_quantity < item.quantity) {
          throw new BadRequestException(`Insufficient stock for ${product.name}`);
        }

        const totalPrice = Number(product.price) * item.quantity;
        totalAmount += totalPrice;

        saleItems.push({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: Number(product.price),
          total_price: totalPrice,
        });
      }

      // Create sale
      const sale = queryRunner.manager.create(Sale, {
        receipt_no: receiptNo,
        shift_id: dto.shift_id,
        user_id: userId,
        total_amount: totalAmount,
      });
      const savedSale = await queryRunner.manager.save(sale);

      // Create sale items
      for (const item of saleItems) {
        const saleItem = queryRunner.manager.create(SaleItem, {
          ...item,
          sale_id: savedSale.id,
        });
        await queryRunner.manager.save(saleItem);
      }

      // Calculate change
      let changeAmount = 0;
      if (dto.payment_method === PaymentMethod.CASH) {
        changeAmount = dto.amount_paid - totalAmount;
        if (changeAmount < 0) {
          throw new BadRequestException('Insufficient payment amount');
        }
      }

      // Create payment
      const payment = queryRunner.manager.create(Payment, {
        sale_id: savedSale.id,
        method: dto.payment_method,
        amount_paid: dto.amount_paid,
        change_amount: changeAmount,
        promptpay_ref: dto.promptpay_ref || undefined,
      });
      await queryRunner.manager.save(payment);

      // Deduct stock
      for (const item of dto.items) {
        await this.productService.updateStock(item.product_id, -item.quantity);
      }

      await queryRunner.commitTransaction();

      return this.saleRepo.findOne({
        where: { id: savedSale.id },
        relations: ['items', 'items.product', 'payment', 'user'],
      }) as Promise<Sale>;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getSaleById(id: number): Promise<Sale | null> {
    return this.saleRepo.findOne({
      where: { id },
      relations: ['items', 'items.product', 'payment', 'user'],
    });
  }

  async getSaleByReceipt(receiptNo: string): Promise<Sale | null> {
    return this.saleRepo.findOne({
      where: { receipt_no: receiptNo },
      relations: ['items', 'items.product', 'payment', 'user'],
    });
  }

  async generatePromptPayQR(amount: number): Promise<{ qr: string; amount: number }> {
    const promptpayId = await this.settingsService.get('promptpay_id');
    if (!promptpayId) {
      throw new BadRequestException('PromptPay ID not configured. Please set it in Settings.');
    }
    const qr = await this.promptPayService.generateQR(promptpayId, amount);
    return { qr, amount };
  }
}
