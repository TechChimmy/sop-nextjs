/**
 * Topaz Client Factory
 * Configures and caches Authorizer and Directory clients.
 */
import {
  Authorizer,
  DirectoryServiceV3,
  policyContext,
  policyInstance,
  identityContext,
} from '@aserto/aserto-node';

export interface TopazConfig {
  authorizerUrl: string;
  directoryUrl: string;
  insecure: boolean;
  caFile?: string;
  policyName: string;
  policyRoot: string;
}

export function getTopazConfig(): TopazConfig {
  const isDev = process.env.NODE_ENV !== 'production';
  const forceInsecure = process.env.TOPAZ_INSECURE === 'true';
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

declare global {
  // eslint-disable-next-line no-var
  var _topazAuthorizer: Authorizer | undefined;
  // eslint-disable-next-line no-var
  var _topazDirectory: ReturnType<typeof DirectoryServiceV3> | undefined;
}

export function getAuthorizer(): Authorizer {
  if (global._topazAuthorizer) return global._topazAuthorizer;
  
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

export function getDirectoryClient(): ReturnType<typeof DirectoryServiceV3> {
  if (global._topazDirectory) return global._topazDirectory;
  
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

export function handleTopazError(error: unknown, context: string): never {
  console.error(`[Topaz Error] ${context}:`, error);
  if (error instanceof Error) throw new Error(`Authorization Service Error: ${error.message}`);
  throw new Error('An unknown error occurred in the Authorization Service.');
}

export { policyContext, policyInstance, identityContext };
