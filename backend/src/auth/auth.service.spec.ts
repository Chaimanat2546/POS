import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../user/user.entity';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let userService: jest.Mocked<UserService>;
  let jwtService: jest.Mocked<JwtService>;

  const mockUser = {
    id: 1,
    username: 'testuser',
    email: 'test@test.com',
    password_hash: 'hashedpassword',
    full_name: 'Test User',
    role: UserRole.EMPLOYEE,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
    shifts: [],
    sales: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UserService,
          useValue: {
            findByUsername: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('mock-jwt-token'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userService = module.get(UserService);
    jwtService = module.get(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = {
      username: 'newuser',
      email: 'new@test.com',
      password: 'password123',
      full_name: 'New User',
    };

    it('should register a new user successfully', async () => {
      userService.findByUsername.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedpassword');
      userService.create.mockResolvedValue(mockUser);

      const result = await service.register(registerDto);

      expect(result).toEqual({
        id: 1,
        username: 'testuser',
        email: 'test@test.com',
        full_name: 'Test User',
        role: UserRole.EMPLOYEE,
        is_active: true,
        created_at: expect.any(Date),
        updated_at: expect.any(Date),
        shifts: [],
        sales: [],
      });
      expect(userService.findByUsername).toHaveBeenCalledWith('newuser');
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
    });

    it('should throw ConflictException when username exists', async () => {
      userService.findByUsername.mockResolvedValue(mockUser);

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
      await expect(service.register(registerDto)).rejects.toThrow('Username already exists');
    });

    it('should register with custom role', async () => {
      userService.findByUsername.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedpassword');
      userService.create.mockResolvedValue({ ...mockUser, role: UserRole.MANAGER });

      const result = await service.register({ ...registerDto, role: UserRole.MANAGER });

      expect(result.role).toBe(UserRole.MANAGER);
    });
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      userService.findByUsername.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login('testuser', 'password123');

      expect(result).toEqual({
        access_token: 'mock-jwt-token',
        user: {
          id: 1,
          username: 'testuser',
          email: 'test@test.com',
          full_name: 'Test User',
          role: UserRole.EMPLOYEE,
        },
      });
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 1,
        username: 'testuser',
        role: UserRole.EMPLOYEE,
      });
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      userService.findByUsername.mockResolvedValue(null);

      await expect(service.login('unknown', 'password')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for inactive user', async () => {
      userService.findByUsername.mockResolvedValue({ ...mockUser, is_active: false });

      await expect(service.login('testuser', 'password')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      userService.findByUsername.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login('testuser', 'wrongpassword')).rejects.toThrow(UnauthorizedException);
    });

    it('should include correct role in JWT payload', async () => {
      const managerUser = { ...mockUser, role: UserRole.MANAGER };
      userService.findByUsername.mockResolvedValue(managerUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await service.login('testuser', 'password123');

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 1,
        username: 'testuser',
        role: UserRole.MANAGER,
      });
    });
  });
});
