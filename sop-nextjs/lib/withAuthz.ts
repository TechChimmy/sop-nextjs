import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { authzEnforcementService } from '@/core/authz/services/AuthzEnforcementService';
import type { SessionUser, AuthzAction, AuthzResourceType } from '@/core/authz/types';

// Standard Route Handler type for Next.js App Router
type RouteHandler = (
  req: NextRequest,
  context: any
) => Promise<NextResponse> | NextResponse;

// Augmented handler that receives the authenticated session
type AuthenticatedRouteHandler = (
  req: NextRequest,
  context: any,
  session: SessionUser
) => Promise<NextResponse> | NextResponse;

/**
 * Standard Authz Wrapper
 */
export function withAuthz(
  action: AuthzAction,
  resourceType: AuthzResourceType,
  handler: AuthenticatedRouteHandler
): RouteHandler {
  return async (req: NextRequest, context: any) => {
    const session = (await getSession()) as SessionUser | null;
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const allowed = await authzEnforcementService.isAllowed(session, action, resourceType);
    
    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return handler(req, context, session);
  };
}

/**
 * Dynamic Authz Wrapper
 */
export function withDynamicAuthz(
  resourceType: AuthzResourceType,
  determineContext: (
    req: Request, 
    context: any
  ) => Promise<{ action: AuthzAction; resourceId?: string }>,
  handler: AuthenticatedRouteHandler
): RouteHandler {
  return async (req: NextRequest, context: any) => {
    const session = (await getSession()) as SessionUser | null;
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const reqClone = req.clone();
    
    try {
      const { action, resourceId } = await determineContext(reqClone, context);
      
      const allowed = await authzEnforcementService.isAllowed(session, action, resourceType, resourceId);
      
      if (!allowed) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      return handler(req, context, session);
    } catch (err) {
      console.error('[withDynamicAuthz] Error determining context:', err);
      return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
    }
  };
}
