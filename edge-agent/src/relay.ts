/**
 * Relay module placeholder
 *
 * In production, this would cache and serve static public assets.
 * It MUST NOT relay user private data.
 */

export function canRelayData(isPrivate: boolean, allowPrivateData: boolean): boolean {
  if (isPrivate && !allowPrivateData) {
    console.warn('[Relay] Blocked: private data relay is not allowed');
    return false;
  }
  return true;
}
