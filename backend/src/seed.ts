import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './user/user.entity';
import { Shift } from './shift/shift.entity';
import { Product } from './product/product.entity';
import { Sale } from './sale/sale.entity';
import { SaleItem } from './sale/sale-item.entity';
import { Payment } from './sale/payment.entity';
import { Setting } from './settings/setting.entity';

async function seed() {
  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    username: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: process.env.DATABASE_NAME || 'pos_db',
    entities: [User, Shift, Product, Sale, SaleItem, Payment, Setting],
    synchronize: true,
  });

  await ds.initialize();
  console.log('🔌 Connected to database');

  const userRepo = ds.getRepository(User);

  // Check if users already exist
  const count = await userRepo.count();
  if (count > 0) {
    console.log(`⚡ พบ user อยู่แล้ว ${count} คน — ข้ามการ seed`);
    await ds.destroy();
    return;
  }

  // --- Seed Users ---
  const salt = await bcrypt.genSalt(10);

  const manager = userRepo.create({
    username: 'manager',
    email: 'manager@mom-pos.com',
    password_hash: await bcrypt.hash('123456', salt),
    full_name: 'ผู้จัดการร้าน',
    role: UserRole.MANAGER,
  });

  const employee = userRepo.create({
    username: 'employee',
    email: 'employee@mom-pos.com',
    password_hash: await bcrypt.hash('123456', salt),
    full_name: 'พนักงาน สมานฉันท์',
    role: UserRole.EMPLOYEE,
  });

  await userRepo.save([manager, employee]);
  console.log('✅ สร้าง user สำเร็จ:');
  console.log('   👤 manager  / 123456  (ผู้จัดการ)');
  console.log('   👤 employee / 123456  (ลูกจ้าง)');

  // --- Seed Settings ---
  const settingRepo = ds.getRepository(Setting);
  await settingRepo.save([
    { key: 'shop_name', value: 'ร้านแม่ค้า MOM POS' },
    { key: 'promptpay_id', value: '0812345678' },
    { key: 'promptpay_name', value: 'ร้านแม่ค้า' },
  ]);
  console.log('✅ ตั้งค่าเริ่มต้นสำเร็จ');

  // --- Seed Products ---
  const productRepo = ds.getRepository(Product);
  const products = [
    { barcode: '8850999220017', name: 'น้ำดื่มสิงห์ 600ml', price: 7, stock_quantity: 100 },
    { barcode: '8851123311034', name: 'มาม่าต้มยำกุ้ง', price: 6, stock_quantity: 50 },
    { barcode: '8850007051015', name: 'โค้กออริจินัล 325ml', price: 12, stock_quantity: 80 },
    { barcode: '8851932415019', name: 'เลย์รสออริจินัล 75g', price: 20, stock_quantity: 30 },
    { barcode: '8858891303217', name: 'ขนมปังฟาร์มเฮ้าส์', price: 35, stock_quantity: 20 },
    { barcode: '8850250000121', name: 'นมหนองโพ UHT 200ml', price: 14, stock_quantity: 60 },
    { barcode: '8851959131008', name: 'สบู่ลักส์ 70g', price: 29, stock_quantity: 40 },
    { barcode: '8850006493816', name: 'เป๊ปซี่ 325ml', price: 12, stock_quantity: 80 },
    { barcode: '8852008300031', name: 'ยาสีฟันคอลเกต 150g', price: 45, stock_quantity: 25 },
    { barcode: '8850100100108', name: 'ข้าวสารตราฉัตร 5kg', price: 189, stock_quantity: 15 },
  ];
  await productRepo.save(products.map(p => productRepo.create(p)));
  console.log(`✅ เพิ่มสินค้าตัวอย่าง ${products.length} รายการ`);

  await ds.destroy();
  console.log('\n🎉 Seed เสร็จสมบูรณ์!');
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
