import { Controller, Post, Get, Param, Body, UseGuards, Req } from '@nestjs/common';
import { NodesService } from './nodes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('nodes')
export class NodesController {
  constructor(private readonly nodesService: NodesService) {}

  @Post('register')
  @UseGuards(JwtAuthGuard)
  async register(
    @Req() req: any,
    @Body() body: { machineHash: string; nodePublicKey: string; mode?: string },
  ) {
    return this.nodesService.registerNode(
      req.user.userId,
      body.machineHash,
      body.nodePublicKey,
      body.mode,
    );
  }

  @Post('heartbeat')
  @UseGuards(JwtAuthGuard)
  async heartbeat(
    @Body() body: { nodeId: string; machineHash: string; cpu: number; memory: number; health: string },
  ) {
    await this.nodesService.heartbeat(body.nodeId, body.machineHash, {
      cpu: body.cpu,
      memory: body.memory,
      health: body.health,
    });
    return { success: true };
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'auditor')
  async listNodes() {
    return this.nodesService.listNodes();
  }

  @Post(':nodeId/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async approveNode(@Param('nodeId') nodeId: string) {
    await this.nodesService.approveNode(nodeId);
    return { success: true };
  }

  @Post(':nodeId/disable')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async disableNode(@Param('nodeId') nodeId: string) {
    await this.nodesService.disableNode(nodeId);
    return { success: true };
  }
}
