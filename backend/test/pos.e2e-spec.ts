import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../src/user/user.entity';
import { Product } from '../src/product/product.entity';
import { Sale } from '../src/sale/sale.entity';
import { SaleItem } from '../src/sale/sale-item.entity';
import { Payment, PaymentMethod } from '../src/sale/payment.entity';
import { Shift } from '../src/shift/shift.entity';
import { Setting } from '../src/settings/setting.entity';
import { AuthModule } from '../src/auth/auth.module';
import { UserModule } from '../src/user/user.module';
import { ProductModule } from '../src/product/product.module';
import { SaleModule } from '../src/sale/sale.module';
import { ShiftModule } from '../src/shift/shift.module';
import { SettingsModule } from '../src/settings/settings.module';
import { DashboardModule } from '../src/dashboard/dashboard.module';
import { ConfigModule } from '@nestjs/config';

describe('POS System E2E Tests', () => {
  let app: INestApplication<App>;
  let userRepo: Repository<User>;
  let productRepo: Repository<Product>;
  let saleRepo: Repository<Sale>;
  let shiftRepo: Repository<Shift>;
  let settingRepo: Repository<Setting>;

  let authToken: string;
  let managerToken: string;
  let testProductId: number;
  let testSaleId: number;
  let testShiftId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [User, Product, Sale, SaleItem, Payment, Shift, Setting],
          synchronize: true,
        }),
        AuthModule,
        UserModule,
        ProductModule,
        SaleModule,
        ShiftModule,
        SettingsModule,
        DashboardModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    userRepo = moduleFixture.get(getRepositoryToken(User));
    productRepo = moduleFixture.get(getRepositoryToken(Product));
    saleRepo = moduleFixture.get(getRepositoryToken(Sale));
    shiftRepo = moduleFixture.get(getRepositoryToken(Shift));
    settingRepo = moduleFixture.get(getRepositoryToken(Setting));
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(async () => {
    // Clean up before each test
    await saleRepo.delete({});
    await productRepo.delete({});
    await shiftRepo.delete({});
    await userRepo.delete({});
    await settingRepo.delete({});
  });

  describe('Authentication Flow', () => {
    it('should register a new employee', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testemployee',
          email: 'employee@test.com',
          password: 'password123',
          full_name: 'Test Employee',
          role: UserRole.EMPLOYEE,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.username).toBe('testemployee');
      expect(response.body.role).toBe(UserRole.EMPLOYEE);
      expect(response.body).not.toHaveProperty('password_hash');
    });

    it('should register a new manager', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testmanager',
          email: 'manager@test.com',
          password: 'managerpass',
          full_name: 'Test Manager',
          role: UserRole.MANAGER,
        })
        .expect(201);

      expect(response.body.role).toBe(UserRole.MANAGER);
    });

    it('should not register duplicate username', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testemployee',
          email: 'employee@test.com',
          password: 'password123',
          full_name: 'Test Employee',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testemployee',
          email: 'duplicate@test.com',
          password: 'password123',
          full_name: 'Duplicate User',
        })
        .expect(409);
    });

    it('should login as employee and get JWT token', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testemployee',
          email: 'employee@test.com',
          password: 'password123',
          full_name: 'Test Employee',
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'testemployee',
          password: 'password123',
        })
        .expect(200);

      expect(response.body).toHaveProperty('access_token');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user.username).toBe('testemployee');
      authToken = response.body.access_token;
    });

    it('should reject login with wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testemployee',
          email: 'employee@test.com',
          password: 'password123',
          full_name: 'Test Employee',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'testemployee',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('should access protected route with valid token', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'testemployee',
          email: 'employee@test.com',
          password: 'password123',
          full_name: 'Test Employee',
        })
        .expect(201);

      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'testemployee',
          password: 'password123',
        })
        .expect(200);

      const token = loginRes.body.access_token;

      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.username).toBe('testemployee');
    });

    it('should reject access without token', async () => {
      await request(app.getHttpServer())
        .get('/users/me')
        .expect(401);
    });
  });

  describe('Product Management Flow', () => {
    beforeEach(async () => {
      // Register and login as manager
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'manager',
          email: 'manager@test.com',
          password: 'managerpass',
          full_name: 'Manager',
          role: UserRole.MANAGER,
        })
        .expect(201);

      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'manager',
          password: 'managerpass',
        })
        .expect(200);

      managerToken = loginRes.body.access_token;
    });

    it('should create a new product', async () => {
      const response = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Test Coffee',
          barcode: 'COFFEE001',
          price: 85.00,
          stock_quantity: 100,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Test Coffee');
      expect(Number(response.body.price)).toBe(85.00);
      testProductId = response.body.id;
    });

    it('should get all products', async () => {
      // Create products first
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 50.00,
          stock_quantity: 100,
        })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThanOrEqual(1);
    });

    it('should get product by id', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 50.00,
          stock_quantity: 100,
        })
        .expect(201);

      const productId = createRes.body.id;

      const response = await request(app.getHttpServer())
        .get(`/products/${productId}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body.id).toBe(productId);
      expect(response.body.name).toBe('Coffee');
    });

    it('should update product', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 50.00,
          stock_quantity: 100,
        })
        .expect(201);

      const productId = createRes.body.id;

      const response = await request(app.getHttpServer())
        .patch(`/products/${productId}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          price: 60.00,
          stock_quantity: 150,
        })
        .expect(200);

      expect(Number(response.body.price)).toBe(60.00);
      expect(response.body.stock_quantity).toBe(150);
    });

    it('should soft delete product', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 50.00,
          stock_quantity: 100,
        })
        .expect(201);

      const productId = createRes.body.id;

      await request(app.getHttpServer())
        .delete(`/products/${productId}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      // Verify product is soft deleted (not returned in list)
      const response = await request(app.getHttpServer())
        .get('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      const deletedProduct = response.body.find((p: Product) => p.id === productId);
      expect(deletedProduct).toBeUndefined();
    });
  });

  describe('Sale Transaction Flow', () => {
    beforeEach(async () => {
      // Setup manager
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'manager',
          email: 'manager@test.com',
          password: 'managerpass',
          full_name: 'Manager',
          role: UserRole.MANAGER,
        })
        .expect(201);

      const managerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'manager',
          password: 'managerpass',
        })
        .expect(200);

      managerToken = managerLogin.body.access_token;

      // Setup employee
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'employee',
          email: 'employee@test.com',
          password: 'employeepass',
          full_name: 'Employee',
        })
        .expect(201);

      const empLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'employee',
          password: 'employeepass',
        })
        .expect(200);

      authToken = empLogin.body.access_token;
    });

    it('should create a sale with cash payment', async () => {
      // Create product
      const productRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 60.00,
          stock_quantity: 100,
        })
        .expect(201);

      // Start shift
      const shiftRes = await request(app.getHttpServer())
        .post('/shifts/start')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          opening_cash: 1000.00,
        })
        .expect(201);

      const shiftId = shiftRes.body.id;

      // Create sale
      const response = await request(app.getHttpServer())
        .post('/sales')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shift_id: shiftId,
          items: [
            { product_id: productRes.body.id, quantity: 2 },
          ],
          payment_method: PaymentMethod.CASH,
          amount_paid: 200.00,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('receipt_no');
      expect(Number(response.body.total_amount)).toBe(120.00); // 60 * 2
    });

    it('should reject sale with insufficient payment', async () => {
      // Create product
      const productRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 100.00,
          stock_quantity: 100,
        })
        .expect(201);

      // Start shift
      const shiftRes = await request(app.getHttpServer())
        .post('/shifts/start')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          opening_cash: 1000.00,
        })
        .expect(201);

      const shiftId = shiftRes.body.id;

      // Try to create sale with insufficient payment
      await request(app.getHttpServer())
        .post('/sales')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shift_id: shiftId,
          items: [
            { product_id: productRes.body.id, quantity: 2 },
          ],
          payment_method: PaymentMethod.CASH,
          amount_paid: 50.00, // Less than 200.00
        })
        .expect(400);
    });

    it('should reject sale with insufficient stock', async () => {
      // Create product with low stock
      const productRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 100.00,
          stock_quantity: 5,
        })
        .expect(201);

      // Start shift
      const shiftRes = await request(app.getHttpServer())
        .post('/shifts/start')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          opening_cash: 1000.00,
        })
        .expect(201);

      const shiftId = shiftRes.body.id;

      // Try to create sale with more than available stock
      await request(app.getHttpServer())
        .post('/sales')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shift_id: shiftId,
          items: [
            { product_id: productRes.body.id, quantity: 10 },
          ],
          payment_method: PaymentMethod.CASH,
          amount_paid: 2000.00,
        })
        .expect(400);
    });

    it('should get sale by id', async () => {
      // Create product
      const productRes = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Coffee',
          barcode: 'COF001',
          price: 60.00,
          stock_quantity: 100,
        })
        .expect(201);

      // Start shift
      const shiftRes = await request(app.getHttpServer())
        .post('/shifts/start')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          opening_cash: 1000.00,
        })
        .expect(201);

      const shiftId = shiftRes.body.id;

      // Create sale
      const saleRes = await request(app.getHttpServer())
        .post('/sales')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          shift_id: shiftId,
          items: [
            { product_id: productRes.body.id, quantity: 1 },
          ],
          payment_method: PaymentMethod.CASH,
          amount_paid: 100.00,
        })
        .expect(201);

      const saleId = saleRes.body.id;

      // Get sale by id
      const response = await request(app.getHttpServer())
        .get(`/sales/${saleId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.id).toBe(saleId);
      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('payment');
    });
  });

  describe('Dashboard Flow', () => {
    beforeEach(async () => {
      // Setup manager
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: 'manager',
          email: 'manager@test.com',
          password: 'managerpass',
          full_name: 'Manager',
          role: UserRole.MANAGER,
        })
        .expect(201);

      const managerLogin = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'manager',
          password: 'managerpass',
        })
        .expect(200);

      managerToken = managerLogin.body.access_token;
    });

    it('should get dashboard stats', async () => {
      const response = await request(app.getHttpServer())
        .get('/dashboard/stats')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalSales');
      expect(response.body).toHaveProperty('totalRevenue');
    });

    it('should get sales summary', async () => {
      const response = await request(app.getHttpServer())
        .get('/dashboard/sales-summary')
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});
