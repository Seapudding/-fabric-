import { Context } from 'fabric-contract-api';
import { AnonymousRatingContract } from '../src/contract';

/**
 * Unit tests for AnonymousRatingContract
 *
 * Tests the chaincode logic using a mock stub without requiring a running Fabric network.
 */

class MockStub {
  private state: Map<string, Buffer> = new Map();
  private txId = 'tx-test-001';
  private compositeKeyIndex = 0;

  createCompositeKey(objectType: string, attributes: string[]): string {
    return `${objectType}:${attributes.join(':')}`;
  }

  async getState(key: string): Promise<Buffer> {
    return this.state.get(key) || Buffer.from('');
  }

  async putState(key: string, value: Buffer): Promise<void> {
    this.state.set(key, value);
  }

  getTxID(): string {
    this._txCounter = (this._txCounter || 0) + 1;
    return `tx-test-${this._txCounter}`;
  }

  private _txCounter: number = 0;

  async getStateByPartialCompositeKey(objectType: string, attributes: string[]): Promise<any> {
    const prefix = `${objectType}:${attributes.filter(a => a).join(':')}`;
    const entries: Array<{ key: string; value: Buffer }> = [];
    for (const [key, value] of this.state.entries()) {
      if (key.startsWith(prefix)) {
        entries.push({ key, value });
      }
    }
    let idx = 0;
    return {
      next: async () => {
        if (idx >= entries.length) return { done: true };
        const entry = entries[idx++];
        return { done: false, value: { key: entry.key, value: entry.value } };
      },
      close: async () => {},
    };
  }

  // Reset state for clean test
  reset(): void {
    this.state.clear();
    this.txId = `tx-test-${Date.now()}`;
  }
}

describe('AnonymousRatingContract', () => {
  let contract: AnonymousRatingContract;
  let ctx: Context;
  let stub: MockStub;

  beforeEach(() => {
    contract = new AnonymousRatingContract();
    stub = new MockStub();
    stub.reset();
    ctx = { stub } as unknown as Context;
  });

  // ==================== Rating Round Tests ====================

  describe('createRatingRound', () => {
    it('should create a new rating round', async () => {
      const round = {
        roundId: 'round-001',
        title: 'Test Round',
        description: 'A test round',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      const result = await contract.createRatingRound(ctx, JSON.stringify(round));
      const parsed = JSON.parse(result);
      expect(parsed.success).toBe(true);
      expect(parsed.roundId).toBe('round-001');
    });

    it('should reject duplicate round creation', async () => {
      const round = {
        roundId: 'round-001',
        title: 'Test Round',
        description: 'A test round',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await expect(
        contract.createRatingRound(ctx, JSON.stringify(round)),
      ).rejects.toThrow('评分活动已存在');
    });
  });

  describe('openRatingRound', () => {
    it('should open a draft round', async () => {
      const round = {
        roundId: 'round-002',
        title: 'Test Round 2',
        description: 'A test round',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      const result = await contract.openRatingRound(ctx, 'round-002');
      const parsed = JSON.parse(result);
      expect(parsed.success).toBe(true);

      const saved = JSON.parse(await contract.getRatingRound(ctx, 'round-002'));
      expect(saved.status).toBe('open');
    });

    it('should reject opening non-existent round', async () => {
      await expect(
        contract.openRatingRound(ctx, 'nonexistent'),
      ).rejects.toThrow('评分活动不存在');
    });
  });

  describe('closeRatingRound', () => {
    it('should close an open round', async () => {
      const round = {
        roundId: 'round-003',
        title: 'Test Round 3',
        description: 'A test round',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-003');
      await contract.closeRatingRound(ctx, 'round-003');

      const saved = JSON.parse(await contract.getRatingRound(ctx, 'round-003'));
      expect(saved.status).toBe('closed');
    });
  });

  // ==================== Ticket Tests ====================

  describe('issueTicket', () => {
    it('should issue a ticket for an existing round', async () => {
      const round = {
        roundId: 'round-ticket',
        title: 'Ticket Test Round',
        description: 'Testing tickets',
        scoreMin: 1,
        scoreMax: 10,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-ticket');

      const result = await contract.issueTicket(ctx, 'round-ticket', 'ticket-hash-001');
      const parsed = JSON.parse(result);
      expect(parsed.success).toBe(true);

      const ticket = JSON.parse(await contract.getTicket(ctx, 'round-ticket', 'ticket-hash-001'));
      expect(ticket.status).toBe('issued');
      expect(ticket.roundId).toBe('round-ticket');
    });

    it('should reject duplicate ticket', async () => {
      const round = {
        roundId: 'round-dup-ticket',
        title: 'Dup Ticket Round',
        description: 'Testing duplicate tickets',
        scoreMin: 1,
        scoreMax: 10,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-dup-ticket');
      await contract.issueTicket(ctx, 'round-dup-ticket', 'ticket-hash-001');

      await expect(
        contract.issueTicket(ctx, 'round-dup-ticket', 'ticket-hash-001'),
      ).rejects.toThrow('票据已存在');
    });
  });

  describe('revokeTicket', () => {
    it('should revoke an issued ticket', async () => {
      const round = {
        roundId: 'round-revoke',
        title: 'Revoke Test Round',
        description: 'Testing revoke',
        scoreMin: 1,
        scoreMax: 10,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-revoke');
      await contract.issueTicket(ctx, 'round-revoke', 'ticket-hash-revoke');

      const result = await contract.revokeTicket(ctx, 'round-revoke', 'ticket-hash-revoke');
      const parsed = JSON.parse(result);
      expect(parsed.success).toBe(true);

      const ticket = JSON.parse(await contract.getTicket(ctx, 'round-revoke', 'ticket-hash-revoke'));
      expect(ticket.status).toBe('revoked');
    });
  });

  // ==================== Rating Submission Tests ====================

  describe('submitRating', () => {
    const setupRound = async () => {
      const round = {
        roundId: 'round-submit',
        title: 'Submit Test Round',
        description: 'Testing submission',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-submit');
      await contract.issueTicket(ctx, 'round-submit', 'ticket-submit-001');
    };

    it('should submit a rating with valid ticket', async () => {
      await setupRound();

      const result = await contract.submitRating(
        ctx,
        'round-submit',
        'ticket-submit-001',
        4,
        'comment-hash-abc',
      );

      const parsed = JSON.parse(result);
      expect(parsed.success).toBe(true);
      expect(parsed.txId).toBeDefined();

      // Verify ticket marked as used
      const ticket = JSON.parse(
        await contract.getTicket(ctx, 'round-submit', 'ticket-submit-001'),
      );
      expect(ticket.status).toBe('used');
    });

    it('should reject submission with reused ticket', async () => {
      await setupRound();

      await contract.submitRating(ctx, 'round-submit', 'ticket-submit-001', 4, '');
      await expect(
        contract.submitRating(ctx, 'round-submit', 'ticket-submit-001', 3, ''),
      ).rejects.toThrow('票据已被使用或已撤销');
    });

    it('should reject score out of range', async () => {
      await setupRound();

      await expect(
        contract.submitRating(ctx, 'round-submit', 'ticket-submit-001', 99, ''),
      ).rejects.toThrow('评分超出范围');
    });

    it('should reject submission when round is not open', async () => {
      const round = {
        roundId: 'round-closed',
        title: 'Closed Round',
        description: 'Already closed',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      // Don't open the round — it stays draft

      await expect(
        contract.submitRating(ctx, 'round-closed', 'any-ticket', 3, ''),
      ).rejects.toThrow('评分活动未开放');
    });

    it('should reject non-existent ticket', async () => {
      const round = {
        roundId: 'round-no-ticket',
        title: 'No Ticket Round',
        description: 'Testing no ticket',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-no-ticket');

      await expect(
        contract.submitRating(ctx, 'round-no-ticket', 'nonexistent-ticket', 3, ''),
      ).rejects.toThrow('匿名票据不存在');
    });
  });

  // ==================== Statistics Tests ====================

  describe('getRatingStats', () => {
    it('should return correct statistics', async () => {
      const round = {
        roundId: 'round-stats',
        title: 'Stats Test Round',
        description: 'Testing stats',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-stats');

      // Issue multiple tickets and submit ratings
      for (let i = 1; i <= 5; i++) {
        const ticketHash = `stats-ticket-${i}`;
        await contract.issueTicket(ctx, 'round-stats', ticketHash);
      }

      await contract.submitRating(ctx, 'round-stats', 'stats-ticket-1', 5, '');
      await contract.submitRating(ctx, 'round-stats', 'stats-ticket-2', 4, '');
      await contract.submitRating(ctx, 'round-stats', 'stats-ticket-3', 3, '');
      await contract.submitRating(ctx, 'round-stats', 'stats-ticket-4', 4, '');
      await contract.submitRating(ctx, 'round-stats', 'stats-ticket-5', 5, '');

      const stats = JSON.parse(await contract.getRatingStats(ctx, 'round-stats'));
      expect(stats.count).toBe(5);
      expect(stats.average).toBe(4.2); // (5+4+3+4+5)/5 = 21/5 = 4.2
      expect(stats.distribution).toEqual({
        '3': 1,
        '4': 2,
        '5': 2,
      });
    });

    it('should return zero stats for empty round', async () => {
      const stats = JSON.parse(await contract.getRatingStats(ctx, 'nonexistent'));
      expect(stats.count).toBe(0);
      expect(stats.average).toBe(0);
    });
  });

  // ==================== Privacy/Security Tests ====================

  describe('Privacy & Security', () => {
    it('should NOT store userId in rating records', async () => {
      const round = {
        roundId: 'round-privacy',
        title: 'Privacy Test',
        description: 'Testing privacy',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'round-privacy');
      await contract.issueTicket(ctx, 'round-privacy', 'privacy-ticket');

      await contract.submitRating(ctx, 'round-privacy', 'privacy-ticket', 4, '');

      const allRatings = JSON.parse(await contract.getRatingsByRound(ctx, 'round-privacy'));
      expect(allRatings.length).toBe(1);

      const rating = allRatings[0];
      // These should NOT exist on-chain
      expect(rating.userId).toBeUndefined();
      expect(rating.username).toBeUndefined();
      expect(rating.machineHash).toBeUndefined();
      expect(rating.ip).toBeUndefined();

      // These SHOULD exist
      expect(rating.roundId).toBe('round-privacy');
      expect(rating.ticketHash).toBe('privacy-ticket');
      expect(rating.score).toBe(4);
    });

    it('should NOT store userId in ticket records', async () => {
      // Create the round first before issuing ticket
      const round = {
        roundId: 'some-round',
        title: 'Some Round',
        description: 'testing',
        scoreMin: 1,
        scoreMax: 5,
        startTime: '2026-06-01T00:00:00Z',
        endTime: '2026-06-30T00:00:00Z',
      };

      await contract.createRatingRound(ctx, JSON.stringify(round));
      await contract.openRatingRound(ctx, 'some-round');
      await contract.issueTicket(ctx, 'some-round', 'anonymous-ticket');

      const ticket = JSON.parse(await contract.getTicket(ctx, 'some-round', 'anonymous-ticket'));
      expect(ticket.userId).toBeUndefined();
      expect(ticket.username).toBeUndefined();
      expect(ticket.ip).toBeUndefined();
    });
  });
});
