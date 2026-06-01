import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import pool from '@/lib/db';
import { buildEntityTree } from '@/lib/tree';
import { getSession } from '@/lib/auth';
import type { Entity } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workflowStatus = searchParams.get('workflow_status');

  try {
    const session = await getSession();

    const [entitiesResult, acceleratorsResult] = await Promise.all([
      pool.query('SELECT * FROM entities ORDER BY order_index ASC'),
      pool.query('SELECT * FROM accelerators ORDER BY created_at ASC'),
    ]);

    const fullTree = buildEntityTree(entitiesResult.rows, acceleratorsResult.rows) as Entity[];

    let templates = fullTree.filter(e => {
      if (e.parent_id) return false;
      const meta = (e.metadata_json ?? {}) as Record<string, unknown>;
      return meta.is_published === true;
    });

    if (workflowStatus) {
      templates = templates.filter(e => {
        const meta = (e.metadata_json ?? {}) as Record<string, unknown>;
        return (meta.template_workflow_status as string | undefined) === workflowStatus;
      });
    }

    if (workflowStatus === 'pending_review' && session) {
      templates = templates.filter(e => {
        const meta = (e.metadata_json ?? {}) as Record<string, unknown>;
        return meta.template_reviewer_id === session.userId;
      });
    }

    return NextResponse.json(templates);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 });
  }
}
