import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parentId = searchParams.get('parent_folder_id');

  let foldersRes, methodsRes;

  if (!parentId || parentId === 'root') {
    foldersRes = await pool.query('SELECT * FROM folders WHERE parent_folder_id IS NULL ORDER BY name ASC');
    methodsRes = await pool.query(
      'SELECT * FROM entities WHERE parent_id IS NULL AND folder_id IS NULL ORDER BY created_at DESC'
    );
  } else {
    foldersRes = await pool.query('SELECT * FROM folders WHERE parent_folder_id = $1 ORDER BY name ASC', [parentId]);
    methodsRes = await pool.query(
      'SELECT * FROM entities WHERE parent_id IS NULL AND folder_id = $1 ORDER BY created_at DESC',
      [parentId]
    );
  }

  return NextResponse.json({ folders: foldersRes.rows, methodologies: methodsRes.rows });
}

export async function POST(req: NextRequest) {
  const { name, parent_folder_id } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

  const parentId = parent_folder_id && parent_folder_id !== 'root' ? parent_folder_id : null;
  const result = await pool.query(
    'INSERT INTO folders (name, parent_folder_id) VALUES ($1, $2) RETURNING *',
    [name.trim(), parentId]
  );

  return NextResponse.json(result.rows[0], { status: 201 });
}
