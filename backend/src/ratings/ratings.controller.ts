import { Controller, Post, Get, Param, Body, UseGuards, Req, Query } from '@nestjs/common';
import { RatingsService } from './ratings.service';
import { SubmitRatingDto } from './dto/submit-rating.dto';
import { CreateRatingRoundDto } from './dto/create-rating-round.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { FabricService } from '../fabric/fabric.service';

@Controller('ratings')
export class RatingsController {
  constructor(
    private readonly ratingsService: RatingsService,
    private readonly fabricService: FabricService,
  ) {}

  /**
   * Phase A: Get an anonymous rating ticket
   */
  @Post(':roundId/ticket')
  @UseGuards(JwtAuthGuard)
  async getTicket(
    @Req() req: any,
    @Param('roundId') roundId: string,
    @Body('machineHash') machineHash: string,
  ) {
    return this.ratingsService.issueTicket(req.user.userId, machineHash, roundId);
  }

  /**
   * Phase B: Submit anonymous rating
   */
  @Post(':roundId/submit')
  @UseGuards(JwtAuthGuard)
  async submitRating(
    @Req() req: any,
    @Param('roundId') roundId: string,
    @Body() dto: SubmitRatingDto,
    @Body('machineHash') machineHash: string,
  ) {
    return this.ratingsService.submitRating(req.user.userId, machineHash, roundId, dto);
  }

  /**
   * Admin: Create rating round
   */
  @Post('rounds')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async createRound(@Body() dto: CreateRatingRoundDto) {
    return this.fabricService.createRatingRound(dto);
  }

  /**
   * Admin: Open rating round
   */
  @Post('rounds/:roundId/open')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async openRound(@Param('roundId') roundId: string) {
    return this.fabricService.openRatingRound(roundId);
  }

  /**
   * Admin: Close rating round
   */
  @Post('rounds/:roundId/close')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async closeRound(@Param('roundId') roundId: string) {
    return this.fabricService.closeRatingRound(roundId);
  }

  /**
   * List rating rounds
   */
  @Get('rounds')
  @UseGuards(JwtAuthGuard)
  async listRounds() {
    return this.fabricService.listRatingRounds();
  }

  /**
   * Get round details
   */
  @Get('rounds/:roundId')
  @UseGuards(JwtAuthGuard)
  async getRound(@Param('roundId') roundId: string) {
    return this.fabricService.getRatingRound(roundId);
  }

  /**
   * Get rating statistics (anonymous — no user ids)
   */
  @Get(':roundId/stats')
  async getStats(@Param('roundId') roundId: string) {
    return this.fabricService.getRatingStats(roundId);
  }
}
