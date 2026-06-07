import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DevicesService } from './devices.service';
import { DeviceBinding } from './device-binding.entity';

const mockDeviceRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('DevicesService', () => {
  let service: DevicesService;
  let repo: Repository<DeviceBinding>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DevicesService,
        { provide: getRepositoryToken(DeviceBinding), useValue: mockDeviceRepo },
      ],
    }).compile();

    service = module.get<DevicesService>(DevicesService);
    repo = module.get<Repository<DeviceBinding>>(getRepositoryToken(DeviceBinding));
  });

  describe('bindDevice', () => {
    it('should bind a device when no existing binding', async () => {
      mockDeviceRepo.findOne.mockResolvedValue(null);

      const binding = { id: 'bind-1', userId: 'user-1', machineHash: 'hash-1', status: 'active' };
      mockDeviceRepo.create.mockReturnValue(binding);
      mockDeviceRepo.save.mockResolvedValue(binding);

      const result = await service.bindDevice('user-1', {
        machineHash: 'hash-1',
        deviceName: 'Test Device',
      });

      expect(result.status).toBe('active');
    });

    it('should reject when user already has an active binding', async () => {
      mockDeviceRepo.findOne.mockResolvedValue({
        id: 'existing',
        userId: 'user-1',
        machineHash: 'old-hash',
        status: 'active',
      });

      await expect(
        service.bindDevice('user-1', { machineHash: 'new-hash' }),
      ).rejects.toThrow('该账号已绑定设备');
    });

    it('should reject when machine hash already bound to another user', async () => {
      // First call — check user binding → null
      // Second call — check machine binding → found
      mockDeviceRepo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'other', userId: 'user-2', machineHash: 'hash-1' });

      await expect(
        service.bindDevice('user-1', { machineHash: 'hash-1' }),
      ).rejects.toThrow('该设备已绑定到其他账号');
    });
  });

  describe('verifyDevice', () => {
    it('should return verified=true for matching binding', async () => {
      mockDeviceRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        machineHash: 'hash-1',
        status: 'active',
      });

      const result = await service.verifyDevice('user-1', {
        machineHash: 'hash-1',
        nonce: 'test',
        signature: 'test',
      });

      expect(result.verified).toBe(true);
    });

    it('should return verified=false when no binding', async () => {
      mockDeviceRepo.findOne.mockResolvedValue(null);

      const result = await service.verifyDevice('user-1', {
        machineHash: 'no-match',
        nonce: 'test',
        signature: 'test',
      });

      expect(result.verified).toBe(false);
    });
  });
});
