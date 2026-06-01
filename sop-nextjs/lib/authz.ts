/**
 * =============================================================================
 * Authorization Helper Layer — lib/authz.ts
 * =============================================================================
 *
 * High-level authorization functions consumed by route handlers, server
 * actions, and middleware. Abstracts Topaz SDK calls into a clean,
 * domain-specific API for enterprise-level use.
 *
 * Features:
 *   - isAllowed(): Dynamic permission checking
 *   - syncUserToTopaz(): Sync users, roles, and groups to the Topaz Directory
 *   - Fail-closed security architecture
 *   - Compatible with JWT/session users
 *
 * Usage:
 *   import { isAllowed, syncUserToTopaz } from '@/lib/authz';
 *
 *   // In a route handler (Permission Check):
 *   const allowed = await isAllowed(session.user, 'write', 'content', contentId);
 *   if (!allowed) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
 *
 *   // On login (User Sync):
 *   await syncUserToTopaz({
 *     id: user.id,
 *     email: user.email,
 *     role: user.role,
 *     groups: user.groups // e.g. ['engineering', 'admin']
 *   });
 *
 * =============================================================================
 */

import {
  getAuthorizer,
  getDirectoryClient,
  getTopazConfig,
  identityContext,
  policyContext,
  policyInstance,
  handleTopazError
} from '@/lib/topaz';

// ---------------------------------------------------------------------------
// Types & Interfaces
// ---------------------------------------------------------------------------

/** Valid actions in the system */
export type AuthzAction =
  | 'read'
  | 'write'
  | 'delete'
  | 'submit'
  | 'review'
  | 'approve'
  | 'publish';

/** Valid resource types in the system */
export type AuthzResourceType =
  | 'content'
  | 'entity'
  | 'folder'
  | 'accelerator'
  | 'system';

/**
 * Standard User object expected from JWT / Session
 */
export interface SessionUser {
  id: string;
  email: string;
  role: string;
  groups?: string[];
  name?: string;
}

// ---------------------------------------------------------------------------
// Core Authorization Methods
// ---------------------------------------------------------------------------

/**
 * isAllowed
 * 
 * Evaluates if a given user is allowed to perform an action on a resource.
 * Integrates directly with the Topaz Authorizer (OPA/Rego) evaluating
 * role-based and relationship-based access policies.
 * 
 * Fail-closed design: Returns false if any error occurs.
 * 
 * @param user         - The user from the session/JWT
 * @param action       - The action they are attempting to perform
 * @param resourceType - The type of resource they are accessing
 * @param resourceId   - (Optional) The specific ID of the resource (for ReBAC checks)
 * @returns            - Boolean indicating if the action is allowed
 */
export async function isAllowed(
  user: SessionUser,
  action: AuthzAction,
  resourceType: AuthzResourceType,
  resourceId?: string
): Promise<boolean> {
  try {
    const authorizer = getAuthorizer();
    const config = getTopazConfig();

    const result = await authorizer.Is({
      identityContext: identityContext(user.id, 'SUB'), // Subject is the user ID
      policyInstance: policyInstance(config.policyName, config.policyRoot),
      policyContext: policyContext('sop.allowed', ['allowed']),
      resourceContext: {
        action,
        user: { 
          id: user.id, 
          role: user.role,
          groups: user.groups || []
        },
        resource: {
          type: resourceType,
          id: resourceId || '',
        },
      },
    });

    return result;
  } catch (error) {
    console.error('[authz] isAllowed error:', error);
    // FAIL CLOSED: If authorizer is down, deny all access.
    return false;
  }
}

// ---------------------------------------------------------------------------
// Directory Synchronization Methods
// ---------------------------------------------------------------------------

/**
 * syncUserToTopaz
 * 
 * Synchronizes user identity, roles, and group memberships into the Topaz
 * Directory Service (V3). Should be triggered upon user login/registration.
 * 
 * Operations:
 * 1. Upserts the user object.
 * 2. Ensures the user's role exists and links them.
 * 3. Ensures the user's groups exist and links them.
 * 
 * Fail-closed design: Logs errors but does not necessarily throw to avoid 
 * blocking auth flows unnecessarily, though standard handling can be applied.
 * 
 * @param user - The user object to sync
 */
export async function syncUserToTopaz(user: SessionUser): Promise<void> {
  try {
    const directory = getDirectoryClient();

    // 1. Upsert the User Object
    await directory.setObject({
      object: {
        type: 'user',
        id: user.id,
        displayName: user.name || user.email,
        properties: {
          email: user.email,
        },
      },
    });

    // 2. Role Assignment Synchronization
    if (user.role) {
      // Ensure role object exists
      await directory.setObject({
        object: {
          type: 'role',
          id: user.role,
          displayName: `Role: ${user.role}`,
          properties: {},
        },
      });

      // Bind User -> Role
      await directory.setRelation({
        relation: {
          subjectType: 'user',
          subjectId: user.id,
          relation: 'member',
          objectType: 'role',
          objectId: user.role,
        }
      });
    }

    // 3. Group Membership Synchronization
    if (user.groups && user.groups.length > 0) {
      for (const group of user.groups) {
        // Ensure group object exists
        await directory.setObject({
          object: {
            type: 'group',
            id: group,
            displayName: `Group: ${group}`,
            properties: {},
          },
        });

        // Bind User -> Group
        await directory.setRelation({
          relation: {
            subjectType: 'user',
            subjectId: user.id,
            relation: 'member',
            objectType: 'group',
            objectId: group,
          }
        });
      }
    }
    
    console.log(`[authz] Successfully synced user ${user.id} to Topaz Directory.`);
  } catch (error) {
    // We log the error but swallow it here so login flows aren't strictly blocked
    // if the directory happens to be temporarily down.
    console.error('[authz] syncUserToTopaz error:', error);
  }
}

/**
 * checkRelation
 * 
 * Performs a direct ReBAC check against the directory to see if a subject
 * has a specific relationship to an object.
 * 
 * @param subjectId   - The ID of the subject (e.g. user ID)
 * @param relation    - The relationship to verify (e.g. 'owner', 'editor')
 * @param objectType  - The type of object being accessed (e.g. 'content')
 * @param objectId    - The specific ID of the object
 */
export async function checkRelation(
  subjectId: string,
  relation: string,
  objectType: AuthzResourceType,
  objectId: string
): Promise<boolean> {
  try {
    const directory = getDirectoryClient();
    
    const result = await directory.check({
      subjectType: 'user',
      subjectId: subjectId,
      relation,
      objectType,
      objectId,
    });

    return result?.check ?? false;
  } catch (error) {
    console.error('[authz] checkRelation error:', error);
    // FAIL CLOSED
    return false;
  }
}
