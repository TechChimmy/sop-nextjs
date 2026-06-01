'use client';

import { useMemo } from 'react';
import type { AuthzAction, AuthzResourceType } from '@/core/authz/types';

/**
 * Interface representing the current user's session data available on the client.
 * In a real app, this might come from a React Context (e.g., SessionProvider) 
 * or a library like next-auth (useSession).
 */
export interface ClientUser {
  id: string;
  role: string;
}

/**
 * Interface for resource-level permissions returned by the API.
 * For true ReBAC (Ownership/Assignment), the API should calculate and return
 * these flags when fetching a resource, since the client cannot query Topaz directly.
 */
export interface ResourcePermissions {
  canEdit?: boolean;
  canReview?: boolean;
  canPublish?: boolean;
  canDelete?: boolean;
}

/**
 * React hook for determining optimistic UI permissions based on the user's role.
 * 
 * @param user The current authenticated user.
 * @param resourcePermissions Optional resource-level overrides provided by the API.
 */
export function useAuthz(
  user: ClientUser | null,
  resourcePermissions?: ResourcePermissions
) {
  return useMemo(() => {
    // Fail closed
    if (!user) {
      return {
        can: () => false,
        isRole: () => false,
      };
    }

    const role = user.role.toLowerCase();

    // 1. Check if user belongs to a specific role
    const isRole = (checkRole: string | string[]) => {
      if (Array.isArray(checkRole)) {
        return checkRole.includes(role);
      }
      return role === checkRole;
    };

    // 2. Optimistic UI check based on RBAC rules.
    // NOTE: This dictates what the UI shows, but the API (Step 7) is the real enforcer.
    const can = (action: AuthzAction, resourceType: AuthzResourceType): boolean => {
      if (role === 'admin') return true;

      switch (action) {
        case 'read':
          // Everyone can read by default in this optimistic UI check
          return true;
        
        case 'write':
        case 'submit':
          // If the API provided a strict flag for this specific resource, trust it
          if (resourcePermissions?.canEdit !== undefined) {
            return resourcePermissions.canEdit;
          }
          // Otherwise fallback to general role check
          return role === 'sme';

        case 'delete':
          if (resourcePermissions?.canDelete !== undefined) {
            return resourcePermissions.canDelete;
          }
          return role === 'sme';

        case 'review':
        case 'approve':
        case 'reject':
          if (resourcePermissions?.canReview !== undefined) {
            return resourcePermissions.canReview;
          }
          return role === 'reviewer';

        case 'publish':
          if (resourcePermissions?.canPublish !== undefined) {
            return resourcePermissions.canPublish;
          }
          return role === 'publisher';

        default:
          return false;
      }
    };

    return { can, isRole };
  }, [user, resourcePermissions]);
}
