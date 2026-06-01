import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { isValidUUID } from '@/lib/tree';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  try {
    const [entity, accelerators] = await Promise.all([
      pool.query('SELECT * FROM entities WHERE id = $1', [id]),
      pool.query('SELECT * FROM accelerators WHERE entity_id = $1 ORDER BY created_at ASC', [id]),
    ]);
    if (!entity.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ...entity.rows[0], accelerators: accelerators.rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch entity' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  try {
    const body = await req.json();
    const sets: string[] = [];
    const vals: unknown[] = [];
    let idx = 1;

    const allowed = [
      'name', 'entity_type', 'parent_id', 'folder_id',
      'has_overview', 'overview_content', 'order_index', 'created_by',
      'entry_criteria', 'exit_criteria', 'metadata_json',
      'references_json', 'additional_links_json',
    ];

    for (const key of allowed) {
      if (key in body) {
        sets.push(`${key} = $${idx}`);
        // Stringify JSON fields if passed as objects
        if (['metadata_json', 'references_json', 'additional_links_json'].includes(key)) {
          vals.push(body[key] == null ? null : JSON.stringify(body[key]));
        } else {
          vals.push(body[key]);
        }
        idx++;
      }
    }

    if (!sets.length) return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });

    vals.push(id);
    const result = await pool.query(
      `UPDATE entities SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`,
      vals
    );
    if (!result.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update entity' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidUUID(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  try {
    await pool.query('DELETE FROM entities WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete entity' }, { status: 500 });
  }
}
