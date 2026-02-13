import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Product } from './product.entity';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private productRepo: Repository<Product>,
  ) {}

  async findAll(search?: string): Promise<Product[]> {
    if (search) {
      return this.productRepo.find({
        where: [
          { name: Like(`%${search}%`), is_active: true },
          { barcode: Like(`%${search}%`), is_active: true },
        ],
        order: { name: 'ASC' },
      });
    }
    return this.productRepo.find({ where: { is_active: true }, order: { name: 'ASC' } });
  }

  async findByBarcode(barcode: string): Promise<Product | null> {
    return this.productRepo.findOne({ where: { barcode, is_active: true } });
  }

  async findByName(name: string): Promise<Product | null> {
    return this.productRepo.findOne({ where: { name, is_active: true } });
  }

  async findById(id: number): Promise<Product | null> {
    return this.productRepo.findOne({ where: { id } });
  }

  async create(data: Partial<Product>): Promise<Product> {
    const product = this.productRepo.create(data);
    return this.productRepo.save(product);
  }

  async update(id: number, data: Partial<Product>): Promise<Product> {
    const product = await this.findById(id);
    if (!product) throw new NotFoundException('Product not found');
    Object.assign(product, data);
    return this.productRepo.save(product);
  }

  async delete(id: number): Promise<void> {
    const product = await this.findById(id);
    if (!product) throw new NotFoundException('Product not found');
    product.is_active = false;
    await this.productRepo.save(product);
  }

  async updateStock(id: number, quantity: number): Promise<Product> {
    const product = await this.findById(id);
    if (!product) throw new NotFoundException('Product not found');
    product.stock_quantity += quantity;
    return this.productRepo.save(product);
  }
}
