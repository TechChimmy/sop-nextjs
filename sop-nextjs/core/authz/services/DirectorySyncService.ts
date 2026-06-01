import { getDirectoryClient } from '@/core/authz/clients/topaz';
import type { SessionUser, AuthzResourceType } from '@/core/authz/types';

export class DirectorySyncService {
  /**
   * Synchronizes user identity, roles, and group memberships into the Topaz Directory.
   */
  public async syncUser(user: SessionUser): Promise<void> {
    try {
      const directory = getDirectoryClient();

      await directory.setObject({
        object: {
          type: 'user',
          id: user.id,
          displayName: user.name || user.email,
          properties: { email: user.email },
        },
      });

      if (user.role) {
        await directory.setObject({
          object: { type: 'role', id: user.role, displayName: `Role: ${user.role}`, properties: {} },
        });
        await directory.setRelation({
          relation: { subjectType: 'user', subjectId: user.id, relation: 'member', objectType: 'role', objectId: user.role }
        });
      }

      if (user.groups && user.groups.length > 0) {
        for (const group of user.groups) {
          await directory.setObject({
            object: { type: 'group', id: group, displayName: `Group: ${group}`, properties: {} },
          });
          await directory.setRelation({
            relation: { subjectType: 'user', subjectId: user.id, relation: 'member', objectType: 'group', objectId: group }
          });
        }
      }
      
      console.log(`[DirectorySyncService] Successfully synced user ${user.id}`);
    } catch (error) {
      console.error('[DirectorySyncService] syncUser error:', error);
    }
  }

  /**
   * Ensures the resource exists and establishes the ownership relation.
   */
  public async syncResourceOwnership(
    resourceType: AuthzResourceType,
    resourceId: string,
    ownerId: string,
    displayName: string
  ): Promise<void> {
    try {
      const directory = getDirectoryClient();

      await directory.setObject({
        object: { type: resourceType, id: resourceId, displayName, properties: {} },
      });

      await directory.setRelation({
        relation: { subjectType: 'user', subjectId: ownerId, relation: 'owner', objectType: resourceType, objectId: resourceId }
      });
    } catch (error) {
      console.error('[DirectorySyncService] syncResourceOwnership error:', error);
    }
  }

  /**
   * Deletes a resource and cleans up relationships in the directory.
   */
  public async removeResource(resourceType: AuthzResourceType, resourceId: string): Promise<void> {
    try {
      const directory = getDirectoryClient();
      await directory.deleteObject({
        objectType: resourceType,
        objectId: resourceId,
        withRelations: true,
      });
    } catch (error) {
      console.error('[DirectorySyncService] removeResource error:', error);
    }
  }
}

// Singleton export
export const directorySyncService = new DirectorySyncService();
