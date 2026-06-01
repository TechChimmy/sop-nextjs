import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { withDynamicAuthz } from '@/lib/withAuthz';
import { directorySyncService } from '@/core/authz/services/DirectorySyncService';
import type { AuthzAction } from '@/core/authz/types';

export const GET = withDynamicAuthz(
  'content',
  async (_req, ctx) => {
    const { id } = await ctx.params;
    return { action: 'read', resourceId: id };
  },
  async (_req, ctx, _session) => {
    const { id } = await ctx.params;
    const result = await pool.query(
      `SELECT c.*, u1.name as created_by_name, u1.email as created_by_email,
       u2.name as reviewer_name, u2.email as reviewer_email,
       e.name as entity_name, a.name as accelerator_name
       FROM contents c
       LEFT JOIN users u1 ON c.created_by_id = u1.id
       LEFT JOIN users u2 ON c.reviewer_id = u2.id
       LEFT JOIN entities e ON c.entity_id = e.id
       LEFT JOIN accelerators a ON c.accelerator_id = a.id
       WHERE c.id = $1`,
      [id]
    );
    if (!result.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(result.rows[0]);
  }
);

export const PATCH = withDynamicAuthz(
  'content',
  async (reqClone, ctx) => {
    const { id } = await ctx.params;
    const body = await reqClone.json();
    
    // Dynamically infer the action based on the payload to enforce workflow policies
    let action: AuthzAction = 'write';
    if (body.status === 'published') {
      action = 'publish';
    } else if (body.status === 'approved') {
      action = 'approve';
    } else if (body.status === 'rejected') {
      action = 'reject';
    } else if (body.status === 'in_review') {
      action = 'submit';
    } else if (body.reviewer_id !== undefined && body.status !== 'draft') {
      action = 'review';
    }

    return { action, resourceId: id };
  },
  async (req, ctx, _session) => {
    const { id } = await ctx.params;
    const body = await req.json(); // Safe because reqClone was used in determineContext
    
    const { title, description, reviewer_id, status, entity_id, accelerator_id } = body;

    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (title !== undefined) { fields.push(`title = $${i++}`); values.push(title); }
    if (description !== undefined) { fields.push(`description = $${i++}`); values.push(description); }
    if (reviewer_id !== undefined) { fields.push(`reviewer_id = $${i++}`); values.push(reviewer_id || null); }
    if (status !== undefined) { fields.push(`status = $${i++}`); values.push(status); }
    if (entity_id !== undefined) { fields.push(`entity_id = $${i++}`); values.push(entity_id || null); }
    if (accelerator_id !== undefined) { fields.push(`accelerator_id = $${i++}`); values.push(accelerator_id || null); }

    if (!fields.length) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

    values.push(id);
    const result = await pool.query(
      `UPDATE contents SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      values
    );

    return NextResponse.json(result.rows[0]);
  }
);

export const DELETE = withDynamicAuthz(
  'content',
  async (_req, ctx) => {
    const { id } = await ctx.params;
    return { action: 'delete', resourceId: id };
  },
  async (_req, ctx, _session) => {
    const { id } = await ctx.params;
    
    const result = await pool.query('DELETE FROM contents WHERE id = $1 RETURNING id', [id]);
    
    if (!result.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Topaz Sync: Remove the resource and all associated relations from the directory
    await directorySyncService.removeResource('content', id);

    return NextResponse.json({ message: 'Deleted' });
  }
);
