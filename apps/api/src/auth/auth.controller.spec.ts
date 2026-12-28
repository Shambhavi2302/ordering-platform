import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RefreshSessionService } from './refresh-session.service';
import type { Response } from 'express';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: Pick<AuthService, 'registerUser' | 'loginUser'>;
  let refreshSessionService: Pick<RefreshSessionService, 'refreshSession' | 'logoutSession'>;

  beforeEach(async () => {
    const user = {
      id: 'user-id',
      name: 'Alex',
      email: 'alex@example.com',
      role: 'CUSTOMER',
    };

    authService = {
      registerUser: jest.fn().mockResolvedValue({
        ...user,
      }),
      loginUser: jest.fn().mockResolvedValue({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        user,
      }),
    };
    refreshSessionService = {
      refreshSession: jest.fn(),
      logoutSession: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: RefreshSessionService, useValue: refreshSessionService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('registers a user and returns the public user fields', async () => {
    const body = {
      name: 'Alex',
      email: 'alex@example.com',
      password: 'password123',
    };

    await expect(controller.register(body)).resolves.toEqual({
      message: 'User created successfully',
      error: false,
      success: true,
      user: {
        id: 'user-id',
        name: 'Alex',
        email: 'alex@example.com',
        role: 'CUSTOMER',
      },
    });
    expect(authService.registerUser).toHaveBeenCalledWith(
      body.name,
      body.email,
      body.password,
    );
  });

  it('returns the public user with the access token on login', async () => {
    const response = { cookie: jest.fn() } as unknown as Response;

    await expect(
      controller.login(
        { email: 'alex@example.com', password: 'password123' },
        response,
      ),
    ).resolves.toEqual({
      message: 'Login successful',
      error: false,
      success: true,
      accessToken: 'access-token',
      user: {
        id: 'user-id',
        name: 'Alex',
        email: 'alex@example.com',
        role: 'CUSTOMER',
      },
    });
  });
});
