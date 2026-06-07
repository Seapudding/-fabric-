import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './user.entity';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  // 首次启动时自动创建管理员账号
  async onModuleInit() {
    const adminExists = await this.findByUsername('admin');
    if (!adminExists) {
      await this.createUser('admin', 'admin123', 'admin');
      console.log('[Seed] 管理员账号已创建: admin / admin123');
    }
    const reviewerExists = await this.findByUsername('user001');
    if (!reviewerExists) {
      await this.createUser('user001', 'password', 'reviewer');
      console.log('[Seed] 评测员账号已创建: user001 / password');
    }
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username } });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async createUser(username: string, password: string, role: string = 'reviewer'): Promise<User> {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const user = this.userRepo.create({ username, passwordHash, role });
    return this.userRepo.save(user);
  }

  async createAdmin(username: string, password: string): Promise<User> {
    return this.createUser(username, password, 'admin');
  }
}
