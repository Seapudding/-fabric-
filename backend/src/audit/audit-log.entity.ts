import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 32, nullable: false })
  action: string;

  @Column({ type: 'text', nullable: true, name: 'detail' })
  detail: string;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'performed_by' })
  performedBy: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
