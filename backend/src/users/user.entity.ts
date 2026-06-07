import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64, unique: true, nullable: false })
  username: string;

  @Column({ type: 'text', nullable: false, name: 'password_hash' })
  passwordHash: string;

  @Column({ type: 'varchar', length: 32, nullable: false, default: 'reviewer' })
  role: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
