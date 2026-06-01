const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: 'postgrespassword',
  database: 'sop_platform'
});

const users = [
  { name: 'Admin User', email: 'admin@example.com', role: 'admin', password: 'Password123!' },
  { name: 'SME Author', email: 'sme@example.com', role: 'sme', password: 'Password123!' },
  { name: 'Reviewer User', email: 'reviewer@example.com', role: 'reviewer', password: 'Password123!' },
  { name: 'Publisher User', email: 'publisher@example.com', role: 'publisher', password: 'Password123!' },
  { name: 'Consumer User', email: 'consumer@example.com', role: 'consumer', password: 'Password123!' },
];

async function seed() {
  try {
    await client.connect();
    console.log('Connected to DB');

    // Attempt to add new enum values (might throw if they already exist, which is fine)
    try {
      await client.query("ALTER TYPE user_role_enum ADD VALUE 'publisher'");
    } catch (e) {
      console.log('Enum publisher may already exist');
    }
    try {
      await client.query("ALTER TYPE user_role_enum ADD VALUE 'consumer'");
    } catch (e) {
      console.log('Enum consumer may already exist');
    }

    for (const user of users) {
      const hash = await bcrypt.hash(user.password, 10);
      try {
        await client.query(
          `INSERT INTO users (name, email, role, password_hash) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role, password_hash = EXCLUDED.password_hash`,
          [user.name, user.email, user.role, hash]
        );
        console.log(`Created user: ${user.email} (${user.role})`);
      } catch (err) {
        console.error(`Failed to insert ${user.email}:`, err.message);
      }
    }
  } catch (err) {
    console.error('Error during seeding:', err);
  } finally {
    await client.end();
  }
}

seed();
