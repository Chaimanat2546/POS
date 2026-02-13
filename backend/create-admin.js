const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function createAdmin() {
  const client = new Client({
    host: 'db',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'pos_db'
  });

  try {
    await client.connect();
    console.log('🔌 Connected to database');

    // Check if users already exist
    const checkResult = await client.query('SELECT COUNT(*) FROM users');
    const count = parseInt(checkResult.rows[0].count);
    
    if (count > 0) {
      console.log(`⚡ พบ user อยู่แล้ว ${count} คน — ไม่ต้องสร้างใหม่`);
      await client.end();
      return;
    }

    // Create manager user
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123456', salt);

    await client.query(
      `INSERT INTO users (username, email, password_hash, full_name, role, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      ['manager', 'manager@mom-pos.com', passwordHash, 'ผู้จัดการร้าน', 'MANAGER', true]
    );

    console.log('✅ สร้าง admin user สำเร็จ!');
    console.log('   👤 Username: manager');
    console.log('   🔑 Password: 123456');
    console.log('   🎖️  Role: MANAGER');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await client.end();
  }
}

createAdmin();
