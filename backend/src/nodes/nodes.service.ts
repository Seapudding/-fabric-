import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EdgeNode } from './edge-node.entity';

@Injectable()
export class NodesService {
  constructor(
    @InjectRepository(EdgeNode)
    private readonly nodeRepo: Repository<EdgeNode>,
  ) {}

  async registerNode(
    userId: string,
    machineHash: string,
    nodePublicKey: string,
    mode: string = 'edge-relay',
  ): Promise<EdgeNode> {
    const node = this.nodeRepo.create({
      userId,
      machineHash,
      nodePublicKey,
      mode,
      status: 'pending', // requires admin approval
    });
    return this.nodeRepo.save(node);
  }

  async approveNode(nodeId: string): Promise<void> {
    const node = await this.nodeRepo.findOne({ where: { id: nodeId } });
    if (!node) throw new NotFoundException('节点不存在');
    node.status = 'approved';
    await this.nodeRepo.save(node);
  }

  async disableNode(nodeId: string): Promise<void> {
    const node = await this.nodeRepo.findOne({ where: { id: nodeId } });
    if (!node) throw new NotFoundException('节点不存在');
    node.status = 'disabled';
    await this.nodeRepo.save(node);
  }

  async heartbeat(
    nodeId: string,
    machineHash: string,
    health: any,
  ): Promise<void> {
    const node = await this.nodeRepo.findOne({ where: { id: nodeId } });
    if (!node) throw new NotFoundException('节点不存在');
    if (node.machineHash !== machineHash) {
      throw new ForbiddenException('机器码不匹配');
    }
    node.lastHeartbeatAt = new Date();
    await this.nodeRepo.save(node);
  }

  async listNodes(): Promise<EdgeNode[]> {
    return this.nodeRepo.find();
  }

  async getNode(nodeId: string): Promise<EdgeNode | null> {
    return this.nodeRepo.findOne({ where: { id: nodeId } });
  }
}
