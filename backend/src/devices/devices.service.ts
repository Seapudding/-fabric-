import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeviceBinding } from './device-binding.entity';
import { BindDeviceDto, VerifyDeviceDto } from './dto/device.dto';

@Injectable()
export class DevicesService {
  constructor(
    @InjectRepository(DeviceBinding)
    private readonly deviceRepo: Repository<DeviceBinding>,
  ) {}

  async bindDevice(userId: string, dto: BindDeviceDto): Promise<DeviceBinding> {
    // Check if user already has an active binding
    const existing = await this.deviceRepo.findOne({
      where: { userId, status: 'active' },
    });

    if (existing) {
      throw new ForbiddenException('该账号已绑定设备。如需更换设备，请提交换绑申请。');
    }

    // Check if this machine hash is already bound to another user
    const machineBound = await this.deviceRepo.findOne({
      where: { machineHash: dto.machineHash, status: 'active' },
    });

    if (machineBound) {
      throw new BadRequestException('该设备已绑定到其他账号。');
    }

    const binding = this.deviceRepo.create({
      userId,
      machineHash: dto.machineHash,
      deviceName: dto.deviceName,
      clientPublicKey: dto.clientPublicKey,
      status: 'active',
    });

    return this.deviceRepo.save(binding);
  }

  async verifyDevice(userId: string, dto: VerifyDeviceDto): Promise<{ verified: boolean }> {
    const binding = await this.deviceRepo.findOne({
      where: { userId, machineHash: dto.machineHash, status: 'active' },
    });

    if (!binding) {
      return { verified: false };
    }

    return { verified: true };
  }

  async getDeviceBinding(userId: string): Promise<DeviceBinding | null> {
    return this.deviceRepo.findOne({
      where: { userId, status: 'active' },
    });
  }

  async requestRebind(userId: string): Promise<DeviceBinding> {
    const binding = await this.getDeviceBinding(userId);
    if (!binding) {
      throw new NotFoundException('未找到设备绑定记录');
    }

    binding.status = 'pending_rebind';
    binding.updatedAt = new Date();
    return this.deviceRepo.save(binding);
  }

  async approveRebind(bindingId: string): Promise<void> {
    const binding = await this.deviceRepo.findOne({ where: { id: bindingId } });
    if (!binding) {
      throw new NotFoundException('未找到设备绑定记录');
    }
    binding.status = 'revoked';
    binding.updatedAt = new Date();
    await this.deviceRepo.save(binding);
  }
}
