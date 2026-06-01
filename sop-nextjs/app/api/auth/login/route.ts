import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { signToken, COOKIE_NAME } from '@/lib/auth';
import { directorySyncService } from '@/core/authz/services/DirectorySyncService';
import type { User } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const result = await pool.query<User & { password_hash: string }>(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    // -------------------------------------------------------------------------
    // Topaz Directory Synchronization
    // -------------------------------------------------------------------------
    // Safe async handling: We await the sync to ensure execution completes 
    // before the lambda freezes (e.g. in serverless environments). 
    // Error fallback is handled inside syncUser which catches and logs 
    // errors without throwing, thus preserving the login flow if Topaz is down.
    await directorySyncService.syncUser({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      // Map a default group based on role for ReBAC scenarios
      groups: [user.role === 'admin' ? 'admin_group' : `${user.role}_group`]
    });

    const response = NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8, // 8 hours
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
