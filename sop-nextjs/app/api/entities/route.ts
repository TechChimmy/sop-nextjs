import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { buildEntityTree, isValidUUID } from '@/lib/tree';

export async function GET() {
  try {
    const entities = await pool.query('SELECT * FROM entities ORDER BY order_index ASC');
    const accelerators = await pool.query('SELECT * FROM accelerators ORDER BY created_at ASC');
    const tree = buildEntityTree(entities.rows, accelerators.rows);
    return NextResponse.json(tree);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch entities' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const {
      name,
      entity_type,
      parent_id,
      folder_id,
      has_overview = false,
      overview_content = null,
      created_by = 'system',
      order_index,
    } = await req.json();

    if (!name?.trim()) return NextResponse.json({ error: 'Valid name is required' }, { status: 400 });
    if (!entity_type?.trim()) return NextResponse.json({ error: 'entity_type is required' }, { status: 400 });
    if (parent_id && !isValidUUID(parent_id)) return NextResponse.json({ error: 'Invalid parent_id' }, { status: 400 });
    if (folder_id && !isValidUUID(folder_id)) return NextResponse.json({ error: 'Invalid folder_id' }, { status: 400 });

    let assignedOrder = order_index;
    if (assignedOrder === undefined || assignedOrder === null) {
      const orderQ = parent_id
        ? 'SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order FROM entities WHERE parent_id = $1'
        : 'SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order FROM entities WHERE parent_id IS NULL';
      const oRes = await pool.query(orderQ, parent_id ? [parent_id] : []);
      assignedOrder = oRes.rows[0].next_order;
    }

    const result = await pool.query(
      `INSERT INTO entities (name, entity_type, parent_id, folder_id, has_overview, overview_content, created_by, order_index)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [name.trim(), entity_type.trim(), parent_id || null, folder_id || null, !!has_overview, overview_content, created_by, assignedOrder]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create entity' }, { status: 500 });
  }
}
