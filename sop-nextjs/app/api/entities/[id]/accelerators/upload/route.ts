import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import pool from '@/lib/db';
import { isValidUUID, detectAcceleratorType } from '@/lib/tree';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid UUID' }, { status: 400 });

  const eRes = await pool.query('SELECT id FROM entities WHERE id = $1', [id]);
  if (!eRes.rows.length) return NextResponse.json({ error: 'Entity not found' }, { status: 404 });

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const name = formData.get('name') as string;

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const timestamp = Date.now();
  const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filename = `${timestamp}-${sanitized}`;

  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  const fileUrl = `/uploads/${filename}`;
  const displayName = name?.trim() || file.name;
  const accType = detectAcceleratorType(file.name);

  const result = await pool.query(
    `INSERT INTO accelerators (entity_id, name, accelerator_type, url) VALUES ($1, $2, $3, $4) RETURNING *`,
    [id, displayName, accType, fileUrl]
  );
  await pool.query('UPDATE entities SET has_accelerators = TRUE WHERE id = $1', [id]);

  return NextResponse.json(result.rows[0], { status: 201 });
}
