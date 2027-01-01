import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import * as argon2 from 'argon2';
import { RefreshSessionService } from './refresh-session.service';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
    constructor(private userService: UsersService, private jwtService: JwtService, private configService: ConfigService, private refreshSessionService: RefreshSessionService) { }

    async registerUser(name: string, email: string, password: string) {
        email = email.trim().toLowerCase();
        const isUserExisting = await this.userService.findByEmail(email);

        if (isUserExisting) {
            throw new ConflictException('Email already exists');
        }
        const hashedPassword = await argon2.hash(password, {
            type: argon2.argon2id,
        });

        try {
            const user = await this.userService.createUser(
                name,
                hashedPassword,
                email,
            )
            return {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        }
        catch (error: unknown) {
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                error.code === 11000
            ) {
                throw new ConflictException('Email already exists')
            }
            throw error;
        }
    }

    async loginUser(email: string, password: string) {
        email = email.trim().toLowerCase();
        const user = await this.userService.findByEmail(email);

        if (!user) {
            throw new UnauthorizedException('User does not exist')
        }

        const storedPassword = user.password;

        const isValid = await argon2.verify(
            storedPassword,
            password,
        );
        if (!isValid) {
            throw new UnauthorizedException("Invalid email or password")
        }
        const payload = { sub: user._id.toString(), role: user.role }

        const refreshPayload={
            ...payload,
            tokenType:'refresh',
            jti:randomUUID()
        }

        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(
                { ...payload, tokenType: 'access' },
                { secret: this.configService.getOrThrow<string>('ACCESS_TOKEN_SECRET'), expiresIn: this.configService.getOrThrow<string>('ACCESS_TOKEN_EXPIRES_IN') as JwtSignOptions['expiresIn'] }
            ),
            this.jwtService.signAsync(
                { ...refreshPayload, tokenType: 'refresh' },
                { secret: this.configService.getOrThrow<string>('REFRESH_TOKEN_SECRET'), expiresIn: this.configService.getOrThrow<string>('REFRESH_TOKEN_EXPIRES_IN') as JwtSignOptions['expiresIn'] },
            )
        ]);

        await this.refreshSessionService.saveSession(
            refreshToken,
            user._id,
            refreshPayload.jti
        )
        return {
            accessToken,
            refreshToken,
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                role: user.role,
            },
        };
    }
}
