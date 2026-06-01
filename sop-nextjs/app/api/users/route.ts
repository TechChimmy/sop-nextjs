import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const role = searchParams.get('role');

  const query = role
    ? 'SELECT id, name, email, role FROM users WHERE role = $1 ORDER BY name ASC'
    : 'SELECT id, name, email, role FROM users ORDER BY name ASC';

  const result = await pool.query(query, role ? [role] : []);
  return NextResponse.json(result.rows);
}

export async function POST(req: NextRequest) {
  const { name, email, password, role } = await req.json();
  if (!name?.trim() || !email?.trim() || !password || !role) {
    return NextResponse.json({ error: 'All fields required' }, { status: 400 });
  }

  const bcrypt = await import('bcryptjs');
  const hash = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at`,
      [name.trim(), email.toLowerCase().trim(), hash, role]
    );
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === '23505') {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
