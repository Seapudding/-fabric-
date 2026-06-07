import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

export interface EdgeNodeConfig {
  nodeId: string;
  enabled: boolean;
  mode: 'client' | 'edge-relay' | 'observer';
  serverRegistry: string;
  heartbeatIntervalSeconds: number;
  maxCpuPercent: number;
  maxMemoryMB: number;
  maxBandwidthMbps: number;
  allowRelayStaticAssets: boolean;
  allowRelayPrivateData: boolean;
  allowRunFabricPeer: boolean;
}

export class Config {
  static defaultConfig(): EdgeNodeConfig {
    return {
      nodeId: `edge-${Date.now()}`,
      enabled: false, // DEFAULT DISABLED — safety first
      mode: 'client',
      serverRegistry: 'https://api.example.com/api/nodes/heartbeat',
      heartbeatIntervalSeconds: 30,
      maxCpuPercent: 20,
      maxMemoryMB: 512,
      maxBandwidthMbps: 5,
      allowRelayStaticAssets: true,
      allowRelayPrivateData: false,
      allowRunFabricPeer: false,
    };
  }

  static load(): EdgeNodeConfig {
    const configPath = process.env.EDGE_CONFIG_PATH
      || path.resolve(__dirname, '../config.yaml');

    if (!fs.existsSync(configPath)) {
      console.log('[Config] config.yaml not found, using defaults (enabled=false)');
      return Config.defaultConfig();
    }

    try {
      const raw = fs.readFileSync(configPath, 'utf-8');
      const parsed = yaml.parse(raw);
      const merged = { ...Config.defaultConfig(), ...parsed };

      // FORCE enabled=false if not explicitly set to true in the config
      if (parsed.enabled !== true) {
        merged.enabled = false;
      }

      return merged;
    } catch (err: any) {
      console.error(`[Config] Error loading config: ${err.message}`);
      return Config.defaultConfig();
    }
  }
}
