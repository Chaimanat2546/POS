import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

const mockProduct: Product = {
  id: 1,
  barcode: '123456789',
  name: 'Test Product',
  image_url: 'http://example.com/image.jpg',
  price: 100.00,
  stock_quantity: 50,
  is_active: true,
  created_at: new Date(),
  updated_at: new Date(),
  sale_items: [],
};

const mockRepository = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('ProductService', () => {
  let service: ProductService;
  let repository: jest.Mocked<Repository<Product>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        {
          provide: getRepositoryToken(Product),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
    repository = module.get(getRepositoryToken(Product));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return all active products', async () => {
      const products = [mockProduct];
      repository.find.mockResolvedValue(products);

      const result = await service.findAll();

      expect(result).toEqual(products);
      expect(repository.find).toHaveBeenCalledWith({
        where: { is_active: true },
        order: { name: 'ASC' },
      });
    });

    it('should search products by name', async () => {
      const products = [mockProduct];
      repository.find.mockResolvedValue(products);

      const result = await service.findAll('Test');

      expect(result).toEqual(products);
      expect(repository.find).toHaveBeenCalledWith({
        where: [
          { name: expect.any(Object), is_active: true },
          { barcode: expect.any(Object), is_active: true },
        ],
        order: { name: 'ASC' },
      });
    });

    it('should return empty array when no products found', async () => {
      repository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findByBarcode', () => {
    it('should return product by barcode', async () => {
      repository.findOne.mockResolvedValue(mockProduct);

      const result = await service.findByBarcode('123456789');

      expect(result).toEqual(mockProduct);
      expect(repository.findOne).toHaveBeenCalledWith({
        where: { barcode: '123456789', is_active: true },
      });
    });

    it('should return null for non-existent barcode', async () => {
      repository.findOne.mockResolvedValue(null);

      const result = await service.findByBarcode('999999999');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return product by id', async () => {
      repository.findOne.mockResolvedValue(mockProduct);

      const result = await service.findById(1);

      expect(result).toEqual(mockProduct);
    });

    it('should return null for non-existent id', async () => {
      repository.findOne.mockResolvedValue(null);

      const result = await service.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new product', async () => {
      const createData = {
        name: 'New Product',
        barcode: '987654321',
        price: 150.00,
        stock_quantity: 100,
      };

      repository.create.mockReturnValue(mockProduct);
      repository.save.mockResolvedValue(mockProduct);

      const result = await service.create(createData);

      expect(repository.create).toHaveBeenCalledWith(createData);
      expect(repository.save).toHaveBeenCalledWith(mockProduct);
      expect(result).toEqual(mockProduct);
    });
  });

  describe('update', () => {
    it('should update product successfully', async () => {
      const updateData = { name: 'Updated Product', price: 200.00 };
      const updatedProduct = { ...mockProduct, ...updateData };

      repository.findOne.mockResolvedValue(mockProduct);
      repository.save.mockResolvedValue(updatedProduct);

      const result = await service.update(1, updateData);

      expect(result.name).toBe('Updated Product');
      expect(result.price).toBe(200.00);
    });

    it('should throw NotFoundException for non-existent product', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.update(999, { name: 'Test' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should soft delete product', async () => {
      repository.findOne.mockResolvedValue(mockProduct);
      repository.save.mockResolvedValue({ ...mockProduct, is_active: false });

      await service.delete(1);

      expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({ is_active: false }));
    });

    it('should throw NotFoundException for non-existent product', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.delete(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStock', () => {
    it('should increase stock', async () => {
      repository.findOne.mockResolvedValue(mockProduct);
      repository.save.mockResolvedValue({ ...mockProduct, stock_quantity: 60 });

      const result = await service.updateStock(1, 10);

      expect(result.stock_quantity).toBe(60);
    });

    it('should decrease stock', async () => {
      repository.findOne.mockResolvedValue(mockProduct);
      repository.save.mockResolvedValue({ ...mockProduct, stock_quantity: 40 });

      const result = await service.updateStock(1, -10);

      expect(result.stock_quantity).toBe(40);
    });

    it('should throw NotFoundException for non-existent product', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.updateStock(999, 10)).rejects.toThrow(NotFoundException);
    });
  });
});
