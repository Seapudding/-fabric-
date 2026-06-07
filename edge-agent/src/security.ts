import { EdgeNodeConfig } from './config';

/**
 * Security Checker — enforces security constraints before agent starts.
 *
 * Forbidden behaviors:
 * - No automatic local port opening
 * - No traffic obfuscation or encryption tunneling
 * - No firewall bypass
 * - No silent background execution
 */
export class SecurityChecker {
  static verify(config: EdgeNodeConfig): void {
    console.log('[Security] Running security checks...');

    // 1. Relay private data check
    if (config.allowRelayPrivateData) {
      throw new Error(
        'SECURITY VIOLATION: allowRelayPrivateData=true is not allowed. ' +
        'Edge Node must not relay user private data.',
      );
    }

    // 2. Fabric peer check
    if (config.allowRunFabricPeer) {
      console.warn(
        '[Security] WARNING: allowRunFabricPeer=true — ' +
        'Running a Fabric peer requires admin deployment and should not be done from edge nodes.',
      );
    }

    // 3. Server registry must be HTTPS
    if (!config.serverRegistry.startsWith('https://')) {
      throw new Error(
        'SECURITY VIOLATION: Server registry must use HTTPS. ' +
        'Edge Agent only connects to official API Gateway via HTTPS 443.',
      );
    }

    // 4. Mode validation
    const validModes = ['client', 'edge-relay', 'observer'];
    if (!validModes.includes(config.mode)) {
      throw new Error(`Invalid mode: ${config.mode}. Must be one of: ${validModes.join(', ')}`);
    }

    console.log('[Security] All checks passed ✓');
  }
}
