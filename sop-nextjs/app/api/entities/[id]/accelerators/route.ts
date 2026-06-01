import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { isValidUUID, detectAcceleratorType } from '@/lib/tree';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid UUID' }, { status: 400 });

  const { name, url } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  if (!url?.trim()) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

  const eRes = await pool.query('SELECT id FROM entities WHERE id = $1', [id]);
  if (!eRes.rows.length) return NextResponse.json({ error: 'Entity not found' }, { status: 404 });

  const accType = detectAcceleratorType(url.trim());
  const result = await pool.query(
    `INSERT INTO accelerators (entity_id, name, accelerator_type, url) VALUES ($1, $2, $3, $4) RETURNING *`,
    [id, name.trim(), accType, url.trim()]
  );
  await pool.query('UPDATE entities SET has_accelerators = TRUE WHERE id = $1', [id]);

  return NextResponse.json(result.rows[0], { status: 201 });
}
