import { Context, Contract, Info, Returns, Transaction } from 'fabric-contract-api';

interface RatingRound {
  roundId: string;
  title: string;
  description: string;
  scoreMin: number;
  scoreMax: number;
  startTime: string;
  endTime: string;
  status: 'draft' | 'open' | 'closed';
  createdBy: string;
  createdAt: string;
}

interface AnonymousTicket {
  ticketHash: string;
  roundId: string;
  status: 'issued' | 'used' | 'revoked';
  issuedAt: string;
  usedAt?: string;
}

interface RatingRecord {
  recordId: string;
  roundId: string;
  ticketHash: string;
  score: number;
  commentHash?: string;
  commitment?: string;
  createdAt: string;
}

@Info({ title: 'AnonymousRating', description: 'Anonymous Rating Chaincode for Hyperledger Fabric' })
export class AnonymousRatingContract extends Contract {

  // ==================== Rating Round Management ====================

  @Transaction()
  async createRatingRound(ctx: Context, roundJson: string): Promise<string> {
    const round: RatingRound = JSON.parse(roundJson);

    const key = ctx.stub.createCompositeKey('round', [round.roundId]);
    const exists = await ctx.stub.getState(key);
    if (exists && exists.length > 0) {
      throw new Error(`评分活动已存在: ${round.roundId}`);
    }

    round.status = 'draft';
    round.createdAt = new Date().toISOString();

    await ctx.stub.putState(key, Buffer.from(JSON.stringify(round)));
    return JSON.stringify({ success: true, roundId: round.roundId });
  }

  @Transaction()
  async openRatingRound(ctx: Context, roundId: string): Promise<string> {
    const key = ctx.stub.createCompositeKey('round', [roundId]);
    const roundBytes = await ctx.stub.getState(key);
    if (!roundBytes || roundBytes.length === 0) {
      throw new Error(`评分活动不存在: ${roundId}`);
    }

    const round: RatingRound = JSON.parse(roundBytes.toString());
    if (round.status !== 'draft') {
      throw new Error(`无法开启状态为 "${round.status}" 的评分活动`);
    }

    round.status = 'open';
    await ctx.stub.putState(key, Buffer.from(JSON.stringify(round)));
    return JSON.stringify({ success: true, roundId });
  }

  @Transaction()
  async closeRatingRound(ctx: Context, roundId: string): Promise<string> {
    const key = ctx.stub.createCompositeKey('round', [roundId]);
    const roundBytes = await ctx.stub.getState(key);
    if (!roundBytes || roundBytes.length === 0) {
      throw new Error(`评分活动不存在: ${roundId}`);
    }

    const round: RatingRound = JSON.parse(roundBytes.toString());
    round.status = 'closed';
    await ctx.stub.putState(key, Buffer.from(JSON.stringify(round)));
    return JSON.stringify({ success: true, roundId });
  }

  @Transaction(false)
  @Returns('string')
  async getRatingRound(ctx: Context, roundId: string): Promise<string> {
    const key = ctx.stub.createCompositeKey('round', [roundId]);
    const roundBytes = await ctx.stub.getState(key);
    if (!roundBytes || roundBytes.length === 0) {
      throw new Error(`评分活动不存在: ${roundId}`);
    }
    return roundBytes.toString();
  }

  @Transaction(false)
  @Returns('string')
  async listRatingRounds(ctx: Context): Promise<string> {
    const iterator = await ctx.stub.getStateByPartialCompositeKey('round', []);
    const results: RatingRound[] = [];
    let result = await iterator.next();
    while (!result.done) {
      const round = JSON.parse(result.value.value.toString()) as RatingRound;
      results.push(round);
      result = await iterator.next();
    }
    await iterator.close();
    return JSON.stringify(results);
  }

  // ==================== Anonymous Ticket Management ====================

  /**
   * Issue an anonymous ticket on-chain.
   * Only stores ticketHash + roundId + status — NO userId, username, or machine info.
   */
  @Transaction()
  async issueTicket(ctx: Context, roundId: string, ticketHash: string): Promise<string> {
    // Validate round exists
    const roundKey = ctx.stub.createCompositeKey('round', [roundId]);
    const roundBytes = await ctx.stub.getState(roundKey);
    if (!roundBytes || roundBytes.length === 0) {
      throw new Error(`评分活动不存在: ${roundId}`);
    }

    // Check ticket uniqueness
    const ticketKey = ctx.stub.createCompositeKey('ticket', [roundId, ticketHash]);
    const exists = await ctx.stub.getState(ticketKey);
    if (exists && exists.length > 0) {
      throw new Error(`票据已存在: ${ticketHash}`);
    }

    const ticket: AnonymousTicket = {
      ticketHash,
      roundId,
      status: 'issued',
      issuedAt: new Date().toISOString(),
    };

    await ctx.stub.putState(ticketKey, Buffer.from(JSON.stringify(ticket)));
    return JSON.stringify({ success: true, ticketHash });
  }

  @Transaction()
  async revokeTicket(ctx: Context, roundId: string, ticketHash: string): Promise<string> {
    const ticketKey = ctx.stub.createCompositeKey('ticket', [roundId, ticketHash]);
    const ticketBytes = await ctx.stub.getState(ticketKey);
    if (!ticketBytes || ticketBytes.length === 0) {
      throw new Error(`票据不存在: ${ticketHash}`);
    }

    const ticket: AnonymousTicket = JSON.parse(ticketBytes.toString());
    if (ticket.status !== 'issued') {
      throw new Error(`票据状态异常: ${ticket.status}`);
    }

    ticket.status = 'revoked';
    await ctx.stub.putState(ticketKey, Buffer.from(JSON.stringify(ticket)));
    return JSON.stringify({ success: true, ticketHash });
  }

  @Transaction(false)
  @Returns('string')
  async getTicket(ctx: Context, roundId: string, ticketHash: string): Promise<string> {
    const ticketKey = ctx.stub.createCompositeKey('ticket', [roundId, ticketHash]);
    const ticketBytes = await ctx.stub.getState(ticketKey);
    if (!ticketBytes || ticketBytes.length === 0) {
      throw new Error(`票据不存在: ${ticketHash}`);
    }
    return ticketBytes.toString();
  }

  // ==================== Rating Submission ====================

  /**
   * Submit an anonymous rating.
   *
   * Validation:
   * 1. Round must exist
   * 2. Round must be open
   * 3. Score within range [scoreMin, scoreMax]
   * 4. ticketHash must exist
   * 5. ticketHash must be in "issued" status
   * 6. After successful submission, ticketHash → "used" (one-time use)
   *
   * NO userId, username, machineHash, or IP is stored on-chain.
   */
  @Transaction()
  async submitRating(
    ctx: Context,
    roundId: string,
    ticketHash: string,
    score: number,
    commentHash: string = '',
    commitment: string = '',
  ): Promise<string> {
    // 1. Validate round exists and is open
    const roundKey = ctx.stub.createCompositeKey('round', [roundId]);
    const roundBytes = await ctx.stub.getState(roundKey);
    if (!roundBytes || roundBytes.length === 0) {
      throw new Error(`评分活动不存在: ${roundId}`);
    }

    const round: RatingRound = JSON.parse(roundBytes.toString());
    if (round.status !== 'open') {
      throw new Error(`评分活动未开放: ${roundId}`);
    }

    // 2. Validate score range
    if (score < round.scoreMin || score > round.scoreMax) {
      throw new Error(`评分超出范围 [${round.scoreMin}, ${round.scoreMax}]: ${score}`);
    }

    // 3. Validate ticket
    const ticketKey = ctx.stub.createCompositeKey('ticket', [roundId, ticketHash]);
    const ticketBytes = await ctx.stub.getState(ticketKey);
    if (!ticketBytes || ticketBytes.length === 0) {
      throw new Error(`匿名票据不存在: ${ticketHash}`);
    }

    const ticket: AnonymousTicket = JSON.parse(ticketBytes.toString());
    if (ticket.status !== 'issued') {
      throw new Error('票据已被使用或已撤销');
    }

    // 4. Mark ticket as used (one-time use — prevents double-voting)
    ticket.status = 'used';
    ticket.usedAt = new Date().toISOString();
    await ctx.stub.putState(ticketKey, Buffer.from(JSON.stringify(ticket)));

    // 5. Create rating record (NO userId, NO username, NO machineHash, NO IP)
    const txId = ctx.stub.getTxID();
    const record: RatingRecord = {
      recordId: txId,
      roundId,
      ticketHash,
      score,
      commentHash,
      commitment,
      createdAt: new Date().toISOString(),
    };

    const ratingKey = ctx.stub.createCompositeKey('rating', [roundId, txId]);
    await ctx.stub.putState(ratingKey, Buffer.from(JSON.stringify(record)));

    return JSON.stringify({ success: true, txId, recordId: txId });
  }

  // ==================== Query / Statistics ====================

  @Transaction(false)
  @Returns('string')
  async getRatingStats(ctx: Context, roundId: string): Promise<string> {
    const iterator = await ctx.stub.getStateByPartialCompositeKey('rating', [roundId]);
    const distribution: Record<string, number> = {};
    let count = 0;
    let sum = 0;

    let result = await iterator.next();
    while (!result.done) {
      const record: RatingRecord = JSON.parse(result.value.value.toString());
      const scoreKey = String(record.score);
      distribution[scoreKey] = (distribution[scoreKey] || 0) + 1;
      sum += record.score;
      count++;
      result = await iterator.next();
    }
    await iterator.close();

    return JSON.stringify({
      roundId,
      count,
      average: count > 0 ? Math.round((sum / count) * 100) / 100 : 0,
      distribution,
    });
  }

  @Transaction(false)
  @Returns('string')
  async getRatingsByRound(ctx: Context, roundId: string): Promise<string> {
    const iterator = await ctx.stub.getStateByPartialCompositeKey('rating', [roundId]);
    const results: RatingRecord[] = [];

    let result = await iterator.next();
    while (!result.done) {
      const record: RatingRecord = JSON.parse(result.value.value.toString());
      results.push(record);
      result = await iterator.next();
    }
    await iterator.close();

    return JSON.stringify(results);
  }
}
