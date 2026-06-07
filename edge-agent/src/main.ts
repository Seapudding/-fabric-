/**
 * Edge Node Agent — Main Entry Point
 *
 * IMPORTANT SECURITY PRINCIPLES:
 * - Default enabled=false — node does NOT auto-start.
 * - User must explicitly opt-in via the frontend NodeContributionPage.
 * - Agent only connects to the official API Gateway via HTTPS 443.
 * - Agent does NOT relay user private data.
 * - Agent does NOT auto-open local ports.
 * - Agent has resource limits: CPU, memory, bandwidth.
 * - Agent provides a stop command.
 * - Does NOT implement traffic obfuscation, port masquerading, or firewall bypass.
 */

import { Config } from './config';
import { Heartbeat } from './heartbeat';
import { HealthMonitor } from './health';
import { SecurityChecker } from './security';

async function main() {
  console.log('[EdgeAgent] Starting Edge Node Agent...');
  console.log('[EdgeAgent] Reading configuration...');

  const config = Config.load();

  // CRITICAL: Do NOT start if enabled=false
  if (!config.enabled) {
    console.log('[EdgeAgent] Edge Node is disabled in config (enabled=false). Not starting.');
    console.log('[EdgeAgent] To enable: set enabled=true in edge-agent config and apply via frontend.');
    process.exit(0);
  }

  // Security check before starting
  SecurityChecker.verify(config);

  console.log(`[EdgeAgent] Mode: ${config.mode}`);
  console.log(`[EdgeAgent] Server Registry: ${config.serverRegistry}`);

  // Start heartbeat (only connects to official API — HTTPS 443)
  const heartbeat = new Heartbeat(config);
  heartbeat.start();

  // Start health monitor
  const healthMonitor = new HealthMonitor(config);
  healthMonitor.start();

  // Graceful shutdown
  const shutdown = () => {
    console.log('[EdgeAgent] Shutting down...');
    heartbeat.stop();
    healthMonitor.stop();
    console.log('[EdgeAgent] Stopped. Goodbye.');
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  console.log('[EdgeAgent] Agent running. Press Ctrl+C to stop.');
}

main().catch((err) => {
  console.error('[EdgeAgent] Fatal error:', err.message);
  process.exit(1);
});
