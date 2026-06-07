import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('device_bindings')
export class DeviceBinding {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: false, name: 'user_id' })
  userId: string;

  @Column({ type: 'text', nullable: false, name: 'machine_hash' })
  machineHash: string;

  @Column({ type: 'text', nullable: true, name: 'device_name' })
  deviceName: string;

  @Column({ type: 'text', nullable: true, name: 'client_public_key' })
  clientPublicKey: string;

  @Column({ type: 'varchar', length: 32, nullable: false, default: 'active' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
