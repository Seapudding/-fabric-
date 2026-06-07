import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async log(action: string, detail: string, performedBy?: string): Promise<void> {
    const entry = this.auditRepo.create({ action, detail, performedBy });
    await this.auditRepo.save(entry);
  }

  async list(limit: number = 100): Promise<AuditLog[]> {
    return this.auditRepo.find({ order: { createdAt: 'DESC' }, take: limit });
  }
}
