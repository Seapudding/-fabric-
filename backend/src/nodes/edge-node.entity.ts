import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('edge_nodes')
export class EdgeNode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: false, name: 'user_id' })
  userId: string;

  @Column({ type: 'text', nullable: false, name: 'machine_hash' })
  machineHash: string;

  @Column({ type: 'text', nullable: false, name: 'node_public_key' })
  nodePublicKey: string;

  @Column({ type: 'varchar', length: 32, nullable: false })
  mode: string;

  @Column({ type: 'varchar', length: 32, nullable: false, default: 'pending' })
  status: string;

  @Column({ type: 'datetime', nullable: true, name: 'last_heartbeat_at' })
  lastHeartbeatAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
