// database/seed.js
// Run: node database/seed.js
// Seeds default admin, sme, and reviewer users

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgrespassword',
  database: process.env.DB_NAME || 'sop_platform',
});

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding users...');

    const users = [
      { name: 'Admin User', email: 'admin@kaartech.com', password: 'admin123', role: 'admin' },
      { name: 'SME User', email: 'sme@kaartech.com', password: 'sme123', role: 'sme' },
      { name: 'Reviewer One', email: 'reviewer1@kaartech.com', password: 'review123', role: 'reviewer' },
      { name: 'Reviewer Two', email: 'reviewer2@kaartech.com', password: 'review123', role: 'reviewer' },
    ];

    for (const u of users) {
      const hash = await bcrypt.hash(u.password, 10);
      await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET name = $1, role = $4`,
        [u.name, u.email, hash, u.role]
      );
      console.log(`  ✅ ${u.role}: ${u.email} / ${u.password}`);
    }

    console.log('\n✨ Seed complete!\n');
    console.log('Login credentials:');
    console.log('  Admin    → admin@kaartech.com    / admin123');
    console.log('  SME      → sme@kaartech.com      / sme123');
    console.log('  Reviewer → reviewer1@kaartech.com / review123');
    console.log('  Reviewer → reviewer2@kaartech.com / review123');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
