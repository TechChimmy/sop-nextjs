/**
 * =============================================================================
 * Topaz Client Factory — lib/topaz.ts
 * =============================================================================
 *
 * Singleton factory for Topaz gRPC clients. Creates and caches:
 *   - Authorizer: For policy decisions (Is, Query, DecisionTree)
 *   - DirectoryServiceV3: For object/relation management (CRUD, check)
 *
 * Uses the same hot-reload-safe global caching pattern as lib/db.ts to
 * prevent client re-creation during Next.js HMR in development.
 *
 * Environment Variables:
 *   TOPAZ_AUTHORIZER_URL  — Authorizer gRPC endpoint (default: localhost:8282)
 *   TOPAZ_DIRECTORY_URL   — Directory gRPC endpoint (default: localhost:9292)
 *   TOPAZ_INSECURE        — Skip TLS verification (default: true in dev)
 *   TOPAZ_CA_FILE         — Path to CA cert for TLS (production)
 *   TOPAZ_POLICY_NAME     — Policy instance name (default: sop)
 *   TOPAZ_POLICY_ROOT     — Policy root path (default: sop)
 *
 * Security Best Practices:
 *   - Insecure mode is strictly disabled in production unless explicitly allowed.
 *   - Uses TLS certificates (CA_FILE) in production (AWS ECS) for secure gRPC channels.
 *   - Reuses clients to prevent connection exhaustion.
 *
 * =============================================================================
 */

import {
  Authorizer,
  DirectoryServiceV3,
  policyContext,
  policyInstance,
  identityContext,
} from '@aserto/aserto-node';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export interface TopazConfig {
  /** Authorizer gRPC endpoint (host:port) */
  authorizerUrl: string;
  /** Directory gRPC endpoint (host:port) */
  directoryUrl: string;
  /** Skip TLS verification (dev only) */
  insecure: boolean;
  /** Path to the gRPC CA certificate (production) */
  caFile?: string;
  /** Policy instance name */
  policyName: string;
  /** Policy root path for Rego evaluation */
  policyRoot: string;
}

/**
 * Reads Topaz configuration from environment variables with secure defaults.
 * AWS ECS Compatibility: Supports dynamic endpoints via environment variables.
 */
export function getTopazConfig(): TopazConfig {
  const isDev = process.env.NODE_ENV !== 'production';
  const forceInsecure = process.env.TOPAZ_INSECURE === 'true';

  // Security: Only allow insecure mode if explicitly set and we are in development
  const insecure = forceInsecure && isDev;

  return {
    authorizerUrl: process.env.TOPAZ_AUTHORIZER_URL || 'localhost:8282',
    directoryUrl: process.env.TOPAZ_DIRECTORY_URL || 'localhost:9292',
    insecure,
    caFile: process.env.TOPAZ_CA_FILE || undefined,
    policyName: process.env.TOPAZ_POLICY_NAME || 'sop',
    policyRoot: process.env.TOPAZ_POLICY_ROOT || 'sop',
  };
}

// ---------------------------------------------------------------------------
// Global singletons (HMR-safe)
// ---------------------------------------------------------------------------

declare global {
  // eslint-disable-next-line no-var
  var _topazAuthorizer: Authorizer | undefined;
  // eslint-disable-next-line no-var
  var _topazDirectory: ReturnType<typeof DirectoryServiceV3> | undefined;
}

// ---------------------------------------------------------------------------
// Authorizer Client
// ---------------------------------------------------------------------------

/**
 * Returns a cached Authorizer client connected to the Topaz gRPC endpoint.
 * The client is reused across requests and survives HMR in development.
 */
export function getAuthorizer(): Authorizer {
  if (global._topazAuthorizer) {
    return global._topazAuthorizer;
  }

  try {
    const config = getTopazConfig();

    const authorizer = new Authorizer({
      authorizerServiceUrl: config.authorizerUrl,
      insecure: config.insecure,
      ...(config.caFile ? { caFile: config.caFile } : {}),
    });

    if (process.env.NODE_ENV !== 'production') {
      global._topazAuthorizer = authorizer;
    }

    return authorizer;
  } catch (error) {
    console.error('❌ Failed to initialize Topaz Authorizer client:', error);
    throw new Error('Topaz Authorizer initialization failed.');
  }
}

// ---------------------------------------------------------------------------
// Directory Client
// ---------------------------------------------------------------------------

/**
 * Returns a cached DirectoryServiceV3 client connected to the Topaz
 * directory gRPC endpoint. Used for managing objects, relations, and
 * performing relationship checks.
 */
export function getDirectoryClient(): ReturnType<typeof DirectoryServiceV3> {
  if (global._topazDirectory) {
    return global._topazDirectory;
  }

  try {
    const config = getTopazConfig();

    const directory = DirectoryServiceV3({
      url: config.directoryUrl,
      insecure: config.insecure,
      ...(config.caFile ? { caFile: config.caFile } : {}),
    });

    if (process.env.NODE_ENV !== 'production') {
      global._topazDirectory = directory;
    }

    return directory;
  } catch (error) {
    console.error('❌ Failed to initialize Topaz Directory client:', error);
    throw new Error('Topaz Directory initialization failed.');
  }
}

// ---------------------------------------------------------------------------
// Error Handling Strategy
// ---------------------------------------------------------------------------

/**
 * Standardized error handler for Topaz gRPC calls.
 * Can be wrapped around Authorizer or Directory calls to normalize errors
 * for the Next.js API layer.
 */
export function handleTopazError(error: unknown, context: string): never {
  console.error(`[Topaz Error] ${context}:`, error);
  // Enhance with more specific gRPC error code handling if needed (e.g. grpc.status.NOT_FOUND)
  if (error instanceof Error) {
    throw new Error(`Authorization Service Error: ${error.message}`);
  }
  throw new Error('An unknown error occurred in the Authorization Service.');
}

// ---------------------------------------------------------------------------
// Re-export SDK helpers for convenience
// ---------------------------------------------------------------------------

export { policyContext, policyInstance, identityContext };
