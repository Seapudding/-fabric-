import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Contract, Gateway, Wallets } from 'fabric-network';
import * as fs from 'fs';
import * as path from 'path';

export interface RatingRoundInput {
  title: string;
  description?: string;
  scoreMin: number;
  scoreMax: number;
  startTime: string;
  endTime: string;
}

export interface RatingStats {
  roundId: string;
  count: number;
  average: number;
  distribution: Record<string, number>;
}

/**
 * Gateway to Hyperledger Fabric chaincode.
 *
 * Set FABRIC_ENABLED=true to invoke a real Fabric network through fabric-network SDK.
 * Leave it false for deterministic local demos without running peer/orderer containers.
 */
@Injectable()
export class FabricService implements OnModuleDestroy {
  private readonly logger = new Logger(FabricService.name);
  private readonly fabricEnabled = process.env.FABRIC_ENABLED === 'true';
  private gateway: Gateway | null = null;
  private contract: Contract | null = null;

  private mockStore: Map<string, any> = new Map();
  private mockTickets: Map<string, any> = new Map();
  private mockRatings: any[] = [];

  async onModuleDestroy() {
    this.gateway?.disconnect();
  }

  async createRatingRound(round: RatingRoundInput): Promise<any> {
    const roundId = `round-${Date.now()}`;
    const record = {
      roundId,
      title: round.title,
      description: round.description || '',
      scoreMin: Number(round.scoreMin),
      scoreMax: Number(round.scoreMax),
      startTime: round.startTime,
      endTime: round.endTime,
      status: 'draft',
      createdBy: 'admin',
      createdAt: new Date().toISOString(),
    };

    if (this.fabricEnabled) {
      const result = await this.submitTransaction('createRatingRound', JSON.stringify(record));
      return { ...result, roundId };
    }

    this.logger.log(`[MockChaincode] createRatingRound: ${roundId}`);
    this.mockStore.set(`round:${roundId}`, record);
    return { success: true, roundId, txId: `mock-tx-${Date.now()}` };
  }

  async openRatingRound(roundId: string): Promise<any> {
    if (this.fabricEnabled) {
      return this.submitTransaction('openRatingRound', roundId);
    }

    const record = this.mockStore.get(`round:${roundId}`);
    if (!record) throw new Error('评分活动不存在');
    record.status = 'open';
    this.mockStore.set(`round:${roundId}`, record);
    this.logger.log(`[MockChaincode] openRatingRound: ${roundId}`);
    return { success: true, roundId, txId: `mock-tx-${Date.now()}` };
  }

  async closeRatingRound(roundId: string): Promise<any> {
    if (this.fabricEnabled) {
      return this.submitTransaction('closeRatingRound', roundId);
    }

    const record = this.mockStore.get(`round:${roundId}`);
    if (!record) throw new Error('评分活动不存在');
    record.status = 'closed';
    this.mockStore.set(`round:${roundId}`, record);
    this.logger.log(`[MockChaincode] closeRatingRound: ${roundId}`);
    return { success: true, roundId, txId: `mock-tx-${Date.now()}` };
  }

  async getRatingRound(roundId: string): Promise<any> {
    if (this.fabricEnabled) {
      return this.evaluateTransaction('getRatingRound', roundId);
    }

    return this.mockStore.get(`round:${roundId}`) || null;
  }

  async listRatingRounds(): Promise<any[]> {
    if (this.fabricEnabled) {
      return this.evaluateTransaction('listRatingRounds');
    }

    const rounds: any[] = [];
    for (const [key, value] of this.mockStore.entries()) {
      if (key.startsWith('round:')) {
        rounds.push(value);
      }
    }
    return rounds;
  }

  async issueTicket(roundId: string, ticketHash: string): Promise<any> {
    if (this.fabricEnabled) {
      return this.submitTransaction('issueTicket', roundId, ticketHash);
    }

    const ticketKey = `ticket:${roundId}:${ticketHash}`;
    if (this.mockTickets.has(ticketKey)) {
      throw new Error('票据已存在');
    }

    const ticket = {
      ticketHash,
      roundId,
      status: 'issued',
      issuedAt: new Date().toISOString(),
    };

    this.mockTickets.set(ticketKey, ticket);
    this.logger.log(`[MockChaincode] issueTicket: round=${roundId} ticketHash=${ticketHash}`);
    return { success: true, txId: `mock-tx-${Date.now()}` };
  }

  async submitRating(
    roundId: string,
    ticketHash: string,
    score: number,
    commentHash: string = '',
  ): Promise<any> {
    if (this.fabricEnabled) {
      return this.submitTransaction(
        'submitRating',
        roundId,
        ticketHash,
        String(score),
        commentHash,
      );
    }

    const round = this.mockStore.get(`round:${roundId}`);
    if (!round) throw new Error('评分活动不存在');
    if (round.status !== 'open') throw new Error('评分活动未开启');
    if (score < round.scoreMin || score > round.scoreMax) {
      throw new Error('评分超出范围');
    }

    const ticketKey = `ticket:${roundId}:${ticketHash}`;
    const ticket = this.mockTickets.get(ticketKey);
    if (!ticket) throw new Error('匿名票据不存在');
    if (ticket.status !== 'issued') throw new Error('票据已被使用或已撤销');

    ticket.status = 'used';
    ticket.usedAt = new Date().toISOString();
    this.mockTickets.set(ticketKey, ticket);

    const txId = `mock-tx-${Date.now()}`;
    this.mockRatings.push({
      recordId: txId,
      roundId,
      ticketHash,
      score,
      commentHash,
      createdAt: new Date().toISOString(),
    });
    this.logger.log(
      `[MockChaincode] submitRating: round=${roundId} score=${score} ticketHash=${ticketHash.substring(0, 16)}...`,
    );
    return { success: true, txId };
  }

  async getRatingStats(roundId: string): Promise<RatingStats> {
    if (this.fabricEnabled) {
      return this.evaluateTransaction('getRatingStats', roundId);
    }

    const ratings = this.mockRatings.filter((r) => r.roundId === roundId);
    const distribution: Record<string, number> = {};
    let sum = 0;
    for (const r of ratings) {
      const scoreKey = String(r.score);
      distribution[scoreKey] = (distribution[scoreKey] || 0) + 1;
      sum += r.score;
    }

    return {
      roundId,
      count: ratings.length,
      average: ratings.length > 0 ? Math.round((sum / ratings.length) * 100) / 100 : 0,
      distribution,
    };
  }

  async getTicket(roundId: string, ticketHash: string): Promise<any> {
    if (this.fabricEnabled) {
      return this.evaluateTransaction('getTicket', roundId, ticketHash);
    }

    return this.mockTickets.get(`ticket:${roundId}:${ticketHash}`) || null;
  }

  private async submitTransaction(name: string, ...args: string[]): Promise<any> {
    const contract = await this.getContract();
    const payload = await contract.submitTransaction(name, ...args);
    this.logger.log(`[Fabric] submit ${name}`);
    return this.parsePayload(payload);
  }

  private async evaluateTransaction(name: string, ...args: string[]): Promise<any> {
    const contract = await this.getContract();
    const payload = await contract.evaluateTransaction(name, ...args);
    this.logger.log(`[Fabric] evaluate ${name}`);
    return this.parsePayload(payload);
  }

  private async getContract(): Promise<Contract> {
    if (this.contract) return this.contract;

    const connectionProfilePath = this.resolveRequiredPath(
      process.env.FABRIC_CONNECTION_PROFILE || './fabric-network/connection-org1.json',
      'FABRIC_CONNECTION_PROFILE',
    );
    const walletPath = this.resolvePath(process.env.FABRIC_WALLET_PATH || './wallet');
    const identity = process.env.FABRIC_IDENTITY || 'appUser';
    const channelName = process.env.FABRIC_CHANNEL_NAME || 'score-channel';
    const chaincodeName = process.env.FABRIC_CHAINCODE_NAME || 'anonymous-rating-chaincode';

    const connectionProfile = JSON.parse(fs.readFileSync(connectionProfilePath, 'utf8'));
    const wallet = await Wallets.newFileSystemWallet(walletPath);
    const identityExists = await wallet.get(identity);
    if (!identityExists) {
      throw new Error(
        `Fabric wallet identity "${identity}" not found in ${walletPath}. Import/enroll it before enabling Fabric mode.`,
      );
    }

    this.gateway = new Gateway();
    await this.gateway.connect(connectionProfile, {
      wallet,
      identity,
      discovery: {
        enabled: process.env.FABRIC_DISCOVERY_ENABLED !== 'false',
        asLocalhost: process.env.FABRIC_AS_LOCALHOST !== 'false',
      },
    });

    const network = await this.gateway.getNetwork(channelName);
    this.contract = network.getContract(chaincodeName);
    this.logger.log(`[Fabric] connected channel=${channelName} chaincode=${chaincodeName}`);
    return this.contract;
  }

  private parsePayload(payload: Buffer): any {
    const text = payload.toString('utf8');
    if (!text) return { success: true };
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  private resolveRequiredPath(value: string, envName: string): string {
    const resolved = this.resolvePath(value);
    if (!fs.existsSync(resolved)) {
      throw new Error(`${envName} points to a missing file or directory: ${resolved}`);
    }
    return resolved;
  }

  private resolvePath(value: string): string {
    if (path.isAbsolute(value)) return value;

    const candidates = [
      path.resolve(process.cwd(), value),
      path.resolve(process.cwd(), '..', value),
      path.resolve(__dirname, '..', '..', value),
    ];
    return candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];
  }
}
