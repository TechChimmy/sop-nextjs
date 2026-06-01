import {
  getAuthorizer,
  getTopazConfig,
  identityContext,
  policyContext,
  policyInstance,
} from '@/core/authz/clients/topaz';
import type { SessionUser, AuthzAction, AuthzResourceType } from '@/core/authz/types';

export class AuthzEnforcementService {
  /**
   * Evaluates if a given user is allowed to perform an action on a resource.
   * Integrates directly with the Topaz Authorizer (OPA/Rego).
   */
  public async isAllowed(
    user: SessionUser,
    action: AuthzAction,
    resourceType: AuthzResourceType,
    resourceId?: string
  ): Promise<boolean> {
    try {
      const authorizer = getAuthorizer();
      const config = getTopazConfig();

      const result = await authorizer.Is({
        identityContext: identityContext(user.id, 'SUB'),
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
      console.error('[AuthzEnforcementService] isAllowed error:', error);
      // Fail closed
      return false;
    }
  }
}

// Singleton export
export const authzEnforcementService = new AuthzEnforcementService();
