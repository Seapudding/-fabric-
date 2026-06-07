import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import * as bcrypt from 'bcryptjs';

const mockUserRepo = {
  findOne: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn(),
};

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should return tokens when credentials are valid', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      const user = { id: 'uuid-1', username: 'testuser', passwordHash, role: 'reviewer' };

      mockUserRepo.findOne.mockResolvedValue(user);
      mockJwtService.sign.mockImplementation((payload, options) => {
        if (options?.expiresIn === '7d') return 'refresh-token-mock';
        return 'access-token-mock';
      });

      const result = await authService.login({ username: 'testuser', password: 'password123' });

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.role).toBe('reviewer');
    });

    it('should throw when user not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(
        authService.login({ username: 'nobody', password: 'password' }),
      ).rejects.toThrow('用户名或密码错误');
    });

    it('should throw when password is wrong', async () => {
      const passwordHash = await bcrypt.hash('correct', 10);
      const user = { id: 'uuid-1', username: 'testuser', passwordHash, role: 'reviewer' };

      mockUserRepo.findOne.mockResolvedValue(user);

      await expect(
        authService.login({ username: 'testuser', password: 'wrongpassword' }),
      ).rejects.toThrow('用户名或密码错误');
    });
  });
});
