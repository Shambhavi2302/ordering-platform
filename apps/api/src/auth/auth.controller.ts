import { Body, Controller, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { RegisterUserDto } from '../common/dto/register-user.dto';
import { AuthService } from './auth.service';
import { LoginUserdto } from '../common/dto/login-user.dto';
import type { Request, Response } from 'express';
import { RefreshSessionService } from './refresh-session.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService, private refreshSessionService: RefreshSessionService) { }

  @Post('register')
  async register(@Body() body: RegisterUserDto) {
    const user = await this.authService.registerUser(
      body.name,
      body.email,
      body.password,
    );

    return {
      message: 'User created successfully',
      error: false,
      success: true,
      user
    };
  }

  @Post('login')
  async login(@Body() body: LoginUserdto, @Res({ passthrough: true }) res: Response) {
    const { accessToken, refreshToken, user } = await this.authService.loginUser(
      body.email,
      body.password
    );

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV == 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000
    })
    return {
      message: 'Login successful',
      error: false,
      success: true,
      accessToken,
      user
    }
  }

  @Post('refresh')
  async refreshSession(@Req() req: Request, @Res({ passthrough: true }) res: Response) {

    const currentRefreshToken = req.cookies?.refreshToken;

    if (!currentRefreshToken) {
      throw new UnauthorizedException("Refresh token not found")
    }

    const { accessToken, refreshToken, user } = await this.refreshSessionService.refreshSession(currentRefreshToken);


    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV == 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return {
      message: 'Token refresh successful',
      error: false,
      success: true,
      accessToken,
      user
    }
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {

    const currentRefreshToken = req.cookies?.refreshToken;

    if (!currentRefreshToken) {
      throw new UnauthorizedException("Refresh token not found")
    }

    await this.refreshSessionService.logoutSession(currentRefreshToken);
    
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
    });

    return {
      message: 'Logout successful',
      success: true,
      error: false,
    };

  }
}
