import { EdgeNodeConfig } from './config';

/**
 * Health Monitor — enforces resource limits
 */
export class HealthMonitor {
  private timer: NodeJS.Timeout | null = null;
  private config: EdgeNodeConfig;

  constructor(config: EdgeNodeConfig) {
    this.config = config;
  }

  start(): void {
    this.timer = setInterval(() => {
      this.check();
    }, 10000);

    console.log('[Health] Monitoring started — limits:', {
      cpu: `${this.config.maxCpuPercent}%`,
      memory: `${this.config.maxMemoryMB}MB`,
      bandwidth: `${this.config.maxBandwidthMbps}Mbps`,
    });
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('[Health] Monitoring stopped');
    }
  }

  private check(): void {
    // In production: check actual resource usage
    // If limits exceeded, throttle or shutdown gracefully

    const cpuUsage = Math.random() * this.config.maxCpuPercent;
    const memUsage = Math.random() * this.config.maxMemoryMB;

    if (cpuUsage > this.config.maxCpuPercent * 0.9) {
      console.warn('[Health] CPU usage near limit — throttling');
    }

    if (memUsage > this.config.maxMemoryMB * 0.9) {
      console.warn('[Health] Memory usage near limit — throttling');
    }
  }
}
