import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import pool from '@/lib/db';
import { withAuthz } from '@/lib/withAuthz';
import { directorySyncService } from '@/core/authz/services/DirectorySyncService';

export const GET = withAuthz('read', 'content', async (req, _ctx, session) => {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  let query = `
    SELECT c.*,
      u1.name as created_by_name, u1.email as created_by_email,
      u2.name as reviewer_name, u2.email as reviewer_email,
      e.name as entity_name,
      a.name as accelerator_name
    FROM contents c
    LEFT JOIN users u1 ON c.created_by_id = u1.id
    LEFT JOIN users u2 ON c.reviewer_id = u2.id
    LEFT JOIN entities e ON c.entity_id = e.id
    LEFT JOIN accelerators a ON c.accelerator_id = a.id
    WHERE 1=1
  `;
  const values: unknown[] = [];
  let i = 1;

  // Role-based filtering logic handled at the DB layer for lists
  if (session.role === 'sme') {
    query += ` AND c.created_by_id = $${i++}`;
    values.push(session.id);
  } else if (session.role === 'reviewer') {
    query += ` AND c.reviewer_id = $${i++}`;
    values.push(session.id);
  }
  // Admin sees all

  if (status) { query += ` AND c.status = $${i++}`; values.push(status); }

  query += ' ORDER BY c.updated_at DESC';
  const result = await pool.query(query, values);
  return NextResponse.json(result.rows);
});

export const POST = withAuthz('write', 'content', async (req, _ctx, session) => {
  const contentType = req.headers.get('content-type') || '';

  let title = '', description = '', entityId = '', acceleratorId = '', reviewerId = '';
  let fileUrl: string | null = null, fileName: string | null = null;

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    title = (formData.get('title') as string) || '';
    description = (formData.get('description') as string) || '';
    entityId = (formData.get('entity_id') as string) || '';
    acceleratorId = (formData.get('accelerator_id') as string) || '';
    reviewerId = (formData.get('reviewer_id') as string) || '';

    const file = formData.get('file') as File | null;
    if (file) {
      const bytes = await file.arrayBuffer();
      const ts = Date.now();
      const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fn = `${ts}-${sanitized}`;
      const dir = path.join(process.cwd(), 'public', 'uploads');
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, fn), Buffer.from(bytes));
      fileUrl = `/uploads/${fn}`;
      fileName = file.name;
    }
  } else {
    const body = await req.json();
    title = body.title || '';
    description = body.description || '';
    entityId = body.entity_id || '';
    acceleratorId = body.accelerator_id || '';
    reviewerId = body.reviewer_id || '';
  }

  if (!title?.trim()) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

  const result = await pool.query(
    `INSERT INTO contents (title, description, entity_id, accelerator_id, created_by_id, reviewer_id, file_url, file_name, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft') RETURNING *`,
    [
      title.trim(),
      description || null,
      entityId || null,
      acceleratorId || null,
      session.id,
      reviewerId || null,
      fileUrl,
      fileName,
    ]
  );

  const newContent = result.rows[0];

  // Topaz Sync: Assign ownership relation in directory
  await directorySyncService.syncResourceOwnership(
    'content',
    newContent.id,
    session.id,
    newContent.title
  );

  return NextResponse.json(newContent, { status: 201 });
});
