import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { name } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

  const result = await pool.query(
    'UPDATE folders SET name = $1 WHERE id = $2 RETURNING *',
    [name.trim(), id]
  );
  if (!result.rows.length) return NextResponse.json({ error: 'Folder not found' }, { status: 404 });

  return NextResponse.json(result.rows[0]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await pool.query('DELETE FROM folders WHERE id = $1 RETURNING *', [id]);
  if (!result.rows.length) return NextResponse.json({ error: 'Folder not found' }, { status: 404 });

  return NextResponse.json({ message: 'Deleted' });
}
