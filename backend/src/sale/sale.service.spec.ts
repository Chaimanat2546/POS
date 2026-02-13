import { Test, TestingModule } from '@nestjs/testing';
import { SaleService } from './sale.service';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { Sale } from './sale.entity';
import { SaleItem } from './sale-item.entity';
import { Payment, PaymentMethod } from './payment.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ProductService } from '../product/product.service';
import { ShiftService } from '../shift/shift.service';
import { PromptPayService } from './promptpay.service';
import { SettingsService } from '../settings/settings.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

const mockSale: Sale = {
  id: 1,
  receipt_no: 'RCP-20240213-0001',
  shift_id: 1,
  user_id: 1,
  total_amount: 300.00,
  created_at: new Date(),
  shift: {} as any,
  user: { id: 1, username: 'testuser' } as any,
  items: [],
  payment: {} as any,
};

const mockQueryRunner = {
  connect: jest.fn(),
  startTransaction: jest.fn(),
  commitTransaction: jest.fn(),
  rollbackTransaction: jest.fn(),
  release: jest.fn(),
  manager: {
    create: jest.fn(),
    save: jest.fn(),
  },
};

const mockDataSource = {
  createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
};

describe('SaleService', () => {
  let service: SaleService;
  let saleRepo: jest.Mocked<Repository<Sale>>;
  let productService: jest.Mocked<ProductService>;
  let settingsService: jest.Mocked<SettingsService>;
  let promptPayService: jest.Mocked<PromptPayService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SaleService,
        {
          provide: getRepositoryToken(Sale),
          useValue: {
            findOne: jest.fn(),
            count: jest.fn().mockResolvedValue(0),
          },
        },
        {
          provide: getRepositoryToken(SaleItem),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Payment),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: ProductService,
          useValue: {
            findById: jest.fn(),
            updateStock: jest.fn(),
          },
        },
        {
          provide: ShiftService,
          useValue: {
            findActiveShift: jest.fn(),
          },
        },
        {
          provide: PromptPayService,
          useValue: {
            generateQR: jest.fn(),
          },
        },
        {
          provide: SettingsService,
          useValue: {
            get: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<SaleService>(SaleService);
    saleRepo = module.get(getRepositoryToken(Sale));
    productService = module.get(ProductService);
    settingsService = module.get(SettingsService);
    promptPayService = module.get(PromptPayService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createSale', () => {
    const createSaleDto = {
      shift_id: 1,
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
      payment_method: PaymentMethod.CASH,
      amount_paid: 500.00,
    };

    it('should create sale successfully with cash payment', async () => {
      const mockProducts = [
        { id: 1, name: 'Product A', price: 100.00, stock_quantity: 50 },
        { id: 2, name: 'Product B', price: 100.00, stock_quantity: 30 },
      ];

      productService.findById
        .mockResolvedValueOnce(mockProducts[0] as any)
        .mockResolvedValueOnce(mockProducts[1] as any);

      mockQueryRunner.manager.create.mockReturnValue(mockSale);
      mockQueryRunner.manager.save.mockResolvedValue(mockSale);
      saleRepo.findOne.mockResolvedValue(mockSale);

      const result = await service.createSale(1, createSaleDto);

      expect(result).toEqual(mockSale);
      expect(productService.updateStock).toHaveBeenCalledTimes(2);
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException when product not found', async () => {
      productService.findById.mockResolvedValue(null);

      await expect(service.createSale(1, createSaleDto)).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException when insufficient stock', async () => {
      const lowStockProduct = { id: 1, name: 'Product A', price: 100.00, stock_quantity: 1 };
      productService.findById.mockResolvedValue(lowStockProduct as any);

      await expect(service.createSale(1, createSaleDto)).rejects.toThrow(BadRequestException);
      await expect(service.createSale(1, createSaleDto)).rejects.toThrow('Insufficient stock');
    });

    it('should throw BadRequestException when insufficient payment', async () => {
      const mockProduct = { id: 1, name: 'Product A', price: 1000.00, stock_quantity: 50 };
      productService.findById.mockResolvedValue(mockProduct as any);

      const lowPaymentDto = { ...createSaleDto, amount_paid: 100.00, items: [{ product_id: 1, quantity: 1 }] };

      await expect(service.createSale(1, lowPaymentDto)).rejects.toThrow(BadRequestException);
      await expect(service.createSale(1, lowPaymentDto)).rejects.toThrow('Insufficient payment');
    });

    it('should calculate correct change for cash payment', async () => {
      const mockProduct = { id: 1, name: 'Product A', price: 100.00, stock_quantity: 50 };
      productService.findById.mockResolvedValue(mockProduct as any);

      const paymentDto = {
        shift_id: 1,
        items: [{ product_id: 1, quantity: 1 }],
        payment_method: PaymentMethod.CASH,
        amount_paid: 200.00,
      };

      mockQueryRunner.manager.create.mockReturnValue(mockSale);
      mockQueryRunner.manager.save.mockResolvedValue(mockSale);
      saleRepo.findOne.mockResolvedValue(mockSale);

      await service.createSale(1, paymentDto);

      const paymentCall = mockQueryRunner.manager.create.mock.calls.find(
        call => call[0].name === 'Payment'
      );
    });

    it('should handle PromptPay payment', async () => {
      const mockProduct = { id: 1, name: 'Product A', price: 100.00, stock_quantity: 50 };
      productService.findById.mockResolvedValue(mockProduct as any);

      const promptPayDto = {
        shift_id: 1,
        items: [{ product_id: 1, quantity: 1 }],
        payment_method: PaymentMethod.PROMPTPAY,
        amount_paid: 100.00,
        promptpay_ref: 'PP123456',
      };

      mockQueryRunner.manager.create.mockReturnValue(mockSale);
      mockQueryRunner.manager.save.mockResolvedValue(mockSale);
      saleRepo.findOne.mockResolvedValue(mockSale);

      const result = await service.createSale(1, promptPayDto);

      expect(result).toEqual(mockSale);
    });

    it('should rollback transaction on error', async () => {
      productService.findById.mockRejectedValue(new Error('Database error'));

      await expect(service.createSale(1, createSaleDto)).rejects.toThrow();
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('getSaleById', () => {
    it('should return sale by id with relations', async () => {
      saleRepo.findOne.mockResolvedValue(mockSale);

      const result = await service.getSaleById(1);

      expect(result).toEqual(mockSale);
      expect(saleRepo.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['items', 'items.product', 'payment', 'user'],
      });
    });

    it('should return null for non-existent sale', async () => {
      saleRepo.findOne.mockResolvedValue(null);

      const result = await service.getSaleById(999);

      expect(result).toBeNull();
    });
  });

  describe('getSaleByReceipt', () => {
    it('should return sale by receipt number', async () => {
      saleRepo.findOne.mockResolvedValue(mockSale);

      const result = await service.getSaleByReceipt('RCP-20240213-0001');

      expect(result).toEqual(mockSale);
    });

    it('should return null for non-existent receipt', async () => {
      saleRepo.findOne.mockResolvedValue(null);

      const result = await service.getSaleByReceipt('RCP-99999999-9999');

      expect(result).toBeNull();
    });
  });

  describe('generatePromptPayQR', () => {
    it('should generate QR code successfully', async () => {
      settingsService.get.mockResolvedValue('0891234567');
      promptPayService.generateQR.mockResolvedValue('mock-qr-data-url');

      const result = await service.generatePromptPayQR(150.00);

      expect(result).toEqual({
        qr: 'mock-qr-data-url',
        amount: 150.00,
      });
      expect(settingsService.get).toHaveBeenCalledWith('promptpay_id');
      expect(promptPayService.generateQR).toHaveBeenCalledWith('0891234567', 150.00);
    });

    it('should throw BadRequestException when PromptPay not configured', async () => {
      settingsService.get.mockResolvedValue(null);

      await expect(service.generatePromptPayQR(100.00)).rejects.toThrow(BadRequestException);
      await expect(service.generatePromptPayQR(100.00)).rejects.toThrow('PromptPay ID not configured');
    });
  });
});
