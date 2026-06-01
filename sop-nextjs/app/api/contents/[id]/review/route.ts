import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'reviewer' && session.role !== 'admin') {
    return NextResponse.json({ error: 'Only reviewers can review content' }, { status: 403 });
  }

  const { action, notes } = await req.json(); // action: 'approve' | 'reject'
  if (!['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Action must be approve or reject' }, { status: 400 });
  }

  const status = action === 'approve' ? 'approved' : 'rejected';

  const result = await pool.query(
    `UPDATE contents SET status = $1, reviewer_notes = $2, reviewer_id = $3 WHERE id = $4 RETURNING *`,
    [status, notes || null, session.userId, id]
  );

  if (!result.rows.length) return NextResponse.json({ error: 'Content not found' }, { status: 404 });
  return NextResponse.json(result.rows[0]);
}
