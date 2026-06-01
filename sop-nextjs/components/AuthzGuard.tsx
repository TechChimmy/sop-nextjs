'use client';

import React from 'react';
import { useAuthz, ClientUser, ResourcePermissions } from '@/hooks/useAuthz';
import type { AuthzAction, AuthzResourceType } from '@/core/authz/types';

interface AuthzGuardProps {
  /** The current user session */
  user: ClientUser | null;
  /** The action to check */
  action: AuthzAction;
  /** The resource type being accessed */
  resourceType: AuthzResourceType;
  /** Optional specific resource permissions from the backend (for ReBAC) */
  resourcePermissions?: ResourcePermissions;
  /** If true, renders a fallback instead of null when unauthorized */
  fallback?: React.ReactNode;
  /** The children to render if authorized */
  children: React.ReactNode;
}

/**
 * A wrapper component that conditionally renders its children based on the 
 * user's authorization level. 
 * 
 * Examples:
 * - Hiding a "Delete" button from non-owners
 * - Hiding a "Publish" button from SMEs
 */
export function AuthzGuard({
  user,
  action,
  resourceType,
  resourcePermissions,
  fallback = null,
  children,
}: AuthzGuardProps) {
  const { can } = useAuthz(user, resourcePermissions);

  if (!can(action, resourceType)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Role-based guard specifically for hiding entire pages or sections (e.g. Admin Dashboard)
 */
export function RoleGuard({
  user,
  allowedRoles,
  fallback = null,
  children,
}: {
  user: ClientUser | null;
  allowedRoles: string | string[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { isRole } = useAuthz(user);

  if (!isRole(allowedRoles) && !isRole('admin')) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
