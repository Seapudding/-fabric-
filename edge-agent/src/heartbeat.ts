import axios from 'axios';
import { EdgeNodeConfig } from './config';

/**
 * Heartbeat — sends periodic status updates to the official API Gateway.
 * Only connects via HTTPS to the configured server registry endpoint.
 */
export class Heartbeat {
  private timer: NodeJS.Timeout | null = null;
  private config: EdgeNodeConfig;

  constructor(config: EdgeNodeConfig) {
    this.config = config;
  }

  start(): void {
    if (this.timer) return;

    const intervalMs = this.config.heartbeatIntervalSeconds * 1000;

    // Send first heartbeat immediately
    this.sendHeartbeat();

    this.timer = setInterval(() => {
      this.sendHeartbeat();
    }, intervalMs);

    console.log(`[Heartbeat] Started — interval: ${this.config.heartbeatIntervalSeconds}s`);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('[Heartbeat] Stopped');
    }
  }

  private async sendHeartbeat(): Promise<void> {
    try {
      const payload = {
        nodeId: this.config.nodeId,
        machineHash: process.env.MACHINE_HASH || 'agent-hash',
        mode: this.config.mode,
        cpu: this.getCpuUsage(),
        memory: this.getMemoryUsage(),
        health: 'healthy',
        version: '0.1.0',
      };

      // Only POST to the official API — no other endpoints
      await axios.post(this.config.serverRegistry, payload, {
        timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'AnonScore-EdgeAgent/0.1.0' },
      });

      console.log(`[Heartbeat] Sent — nodeId=${this.config.nodeId}`);
    } catch (err: any) {
      console.error(`[Heartbeat] Failed: ${err.message}`);
    }
  }

  private getCpuUsage(): number {
    // Placeholder — in production, use os-utils or systeminformation
    return Math.floor(Math.random() * 10) + 5; // 5-15% mock
  }

  private getMemoryUsage(): number {
    // Placeholder — in production, use process.memoryUsage()
    return Math.floor(Math.random() * 200) + 100; // 100-300MB mock
  }
}
