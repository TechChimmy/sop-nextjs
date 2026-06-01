const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5433'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgrespassword',
  database: process.env.DB_NAME || 'sop_platform',
});

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('Running migration: adding rich attribute columns to entities...');
    await client.query(`
      ALTER TABLE entities
        ADD COLUMN IF NOT EXISTS entry_criteria TEXT,
        ADD COLUMN IF NOT EXISTS exit_criteria TEXT,
        ADD COLUMN IF NOT EXISTS metadata_json JSONB DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS references_json JSONB DEFAULT '[]',
        ADD COLUMN IF NOT EXISTS additional_links_json JSONB DEFAULT '[]'
    `);
    console.log('Migration complete!');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
