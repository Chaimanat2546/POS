import { Controller, Post, Get, Param, Body, UseGuards, Request } from '@nestjs/common';
import { SaleService } from './sale.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNumber, IsArray, IsEnum, IsOptional, IsString, ValidateNested, Min, IsPositive, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from './payment.entity';

class SaleItemDto {
  @IsNumber({}, { message: 'รหัสสินค้าต้องเป็นตัวเลข' })
  product_id: number;

  @IsNumber({}, { message: 'จำนวนต้องเป็นตัวเลข' })
  @Min(1, { message: 'จำนวนต้องอย่างน้อย 1' })
  quantity: number;
}

class CreateSaleDto {
  @IsNumber({}, { message: 'ต้องระบุกะ' })
  shift_id: number;

  @IsArray({ message: 'ต้องมีรายการสินค้า' })
  @ArrayMinSize(1, { message: 'ต้องมีสินค้าอย่างน้อย 1 รายการ' })
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];

  @IsEnum(PaymentMethod, { message: 'วิธีชำระเงินไม่ถูกต้อง' })
  payment_method: PaymentMethod;

  @IsNumber({}, { message: 'จำนวนเงินที่รับต้องเป็นตัวเลข' })
  @IsPositive({ message: 'จำนวนเงินที่รับต้องมากกว่า 0' })
  amount_paid: number;

  @IsOptional()
  @IsString()
  promptpay_ref?: string;
}

class PromptPayQRDto {
  @IsNumber({}, { message: 'จำนวนเงินต้องเป็นตัวเลข' })
  @IsPositive({ message: 'จำนวนเงินต้องมากกว่า 0' })
  amount: number;
}

@ApiTags('Sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sales')
export class SaleController {
  constructor(private saleService: SaleService) {}

  @Post()
  async createSale(@Request() req: any, @Body() dto: CreateSaleDto) {
    return this.saleService.createSale(req.user.id, dto);
  }

  @Get(':id')
  async getSaleById(@Param('id') id: number) {
    return this.saleService.getSaleById(id);
  }

  @Get('receipt/:receiptNo')
  async getSaleByReceipt(@Param('receiptNo') receiptNo: string) {
    return this.saleService.getSaleByReceipt(receiptNo);
  }

  @Post('promptpay-qr')
  async generatePromptPayQR(@Body() dto: PromptPayQRDto) {
    return this.saleService.generatePromptPayQR(dto.amount);
  }
}
