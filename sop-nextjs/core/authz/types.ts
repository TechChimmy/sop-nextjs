/**
 * Core Authorization Types
 */

/** Valid actions in the system */
export type AuthzAction =
  | 'read'
  | 'write'
  | 'delete'
  | 'submit'
  | 'review'
  | 'approve'
  | 'reject'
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
