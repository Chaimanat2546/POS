import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ProductService } from './product.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsNotEmpty, Min, MaxLength, IsPositive } from 'class-validator';

class CreateProductDto {
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Barcode ต้องไม่เกิน 50 ตัวอักษร' })
  barcode?: string;

  @IsNotEmpty({ message: 'กรุณากรอกชื่อสินค้า' })
  @IsString()
  @MaxLength(200, { message: 'ชื่อสินค้าต้องไม่เกิน 200 ตัวอักษร' })
  name: string;

  @IsNumber({}, { message: 'ราคาต้องเป็นตัวเลข' })
  @IsPositive({ message: 'ราคาต้องมากกว่า 0' })
  price: number;

  @IsOptional()
  @IsNumber({}, { message: 'จำนวนสต็อกต้องเป็นตัวเลข' })
  @Min(0, { message: 'จำนวนสต็อกต้องไม่ติดลบ' })
  stock_quantity?: number;
}

class UpdateProductDto {
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Barcode ต้องไม่เกิน 50 ตัวอักษร' })
  barcode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'ชื่อสินค้าต้องไม่เกิน 200 ตัวอักษร' })
  name?: string;

  @IsOptional()
  @IsNumber({}, { message: 'ราคาต้องเป็นตัวเลข' })
  @IsPositive({ message: 'ราคาต้องมากกว่า 0' })
  price?: number;

  @IsOptional()
  @IsNumber({}, { message: 'จำนวนสต็อกต้องเป็นตัวเลข' })
  @Min(0, { message: 'จำนวนสต็อกต้องไม่ติดลบ' })
  stock_quantity?: number;
}

@ApiTags('Products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductController {
  constructor(private productService: ProductService) {}

  @Get()
  async findAll(@Query('search') search?: string) {
    return this.productService.findAll(search);
  }

  @Get('barcode/:code')
  async findByBarcode(@Param('code') code: string) {
    return this.productService.findByBarcode(code);
  }

  @Get('name/:name')
  async findByName(@Param('name') name: string) {
    return this.productService.findByName(decodeURIComponent(name));
  }

  @Get(':id')
  async findById(@Param('id') id: number) {
    return this.productService.findById(id);
  }

  @Post()
  async create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Patch(':id')
  async update(@Param('id') id: number, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  @Delete(':id')
  async delete(@Param('id') id: number) {
    return this.productService.delete(id);
  }

  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads/products',
        filename: (req, file, cb) => {
          const uniqueName = `${Date.now()}${extname(file.originalname)}`;
          cb(null, uniqueName);
        },
      }),
    }),
  )
  async uploadImage(@Param('id') id: number, @UploadedFile() file: Express.Multer.File) {
    const imageUrl = `/uploads/products/${file.filename}`;
    return this.productService.update(id, { image_url: imageUrl });
  }
}
