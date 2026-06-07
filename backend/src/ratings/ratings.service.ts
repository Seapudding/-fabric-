import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import * as uuid from 'uuid';
import { IssuedTicket } from './issued-ticket.entity';
import { DevicesService } from '../devices/devices.service';
import { SubmitRatingDto } from './dto/submit-rating.dto';
import { CreateRatingRoundDto } from './dto/create-rating-round.dto';
import { FabricService } from '../fabric/fabric.service';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(IssuedTicket)
    private readonly ticketRepo: Repository<IssuedTicket>,
    private readonly devicesService: DevicesService,
    private readonly fabricService: FabricService,
  ) {}

  /**
   * Phase A: Issue an anonymous rating ticket to the user
   * - Verifies JWT identity
   * - Verifies device binding
   * - Ensures one ticket per user per round
   * - Generates ratingTicket (randomUUID) and ticketHash
   * - Calls chaincode issueTicket
   * - Records hasIssuedTicket = true in local DB
   */
  async issueTicket(userId: string, machineHash: string, roundId: string) {
    // 1. Verify device binding
    const binding = await this.devicesService.getDeviceBinding(userId);
    if (!binding) {
      throw new ForbiddenException('请先绑定设备后再参与评分');
    }
    if (binding.machineHash !== machineHash) {
      throw new ForbiddenException('设备不匹配，请使用已绑定的设备');
    }

    // 2. Check if user already got a ticket for this round
    const existing = await this.ticketRepo.findOne({
      where: { userId, roundId },
    });
    if (existing) {
      throw new BadRequestException('您已领取过本轮评分票据，不能重复领取');
    }

    // 3. Generate anonymous ticket
    const ratingTicket = uuid.v4();
    const ticketHashSalt = process.env.TICKET_HASH_SALT || 'ticket-salt-change-me';
    const ticketHash = crypto
      .createHash('sha256')
      .update(ratingTicket + roundId + ticketHashSalt)
      .digest('hex');

    // 4. Call chaincode to issue ticket on-chain
    try {
      await this.fabricService.issueTicket(roundId, ticketHash);
    } catch (err: any) {
      throw new BadRequestException(`链码签发票据失败: ${err.message}`);
    }

    // 5. Record in local DB that user has been issued a ticket
    const record = this.ticketRepo.create({ userId, roundId, ticketHash });
    await this.ticketRepo.save(record);

    // 6. Return ticket to client (ratingTicket is the secret, ticketHash is public on-chain)
    return { ratingTicket, ticketHash };
  }

  /**
   * Phase B: Submit anonymous rating
   * - Recomputes ticketHash from ratingTicket
   * - Does NOT send userId to chaincode
   * - Only sends roundId, ticketHash, score, commentHash
   */
  async submitRating(userId: string, machineHash: string, roundId: string, dto: SubmitRatingDto) {
    // 1. Recompute ticketHash
    const ticketHashSalt = process.env.TICKET_HASH_SALT || 'ticket-salt-change-me';
    const ticketHash = crypto
      .createHash('sha256')
      .update(dto.ratingTicket + roundId + ticketHashSalt)
      .digest('hex');

    // 2. Verify device binding
    const binding = await this.devicesService.getDeviceBinding(userId);
    if (!binding) {
      throw new ForbiddenException('请先绑定设备');
    }
    if (binding.machineHash !== machineHash) {
      throw new ForbiddenException('设备不匹配');
    }

    // 3. Verify ticket locally
    const ticket = await this.ticketRepo.findOne({ where: { ticketHash } });
    if (!ticket) {
      throw new BadRequestException('无效的评分票据');
    }

    // 4. Compute commentHash (comment is not stored on-chain for privacy)
    const commentHash = dto.comment
      ? crypto.createHash('sha256').update(dto.comment).digest('hex')
      : '';

    // 5. Call chaincode to submit rating (NO userId, NO IP, NO machineHash in tx)
    try {
      const result = await this.fabricService.submitRating(
        roundId,
        ticketHash,
        dto.score,
        commentHash,
      );
      return result;
    } catch (err: any) {
      throw new BadRequestException(`提交评分失败: ${err.message}`);
    }
  }
}
