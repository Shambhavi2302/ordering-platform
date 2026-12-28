import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";

import * as argon2 from 'argon2';
import { Refresh, RefreshDocument } from "./refresh-schema.schema";
import { Model, Types } from "mongoose";
import { JwtService, JwtSignOptions } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "crypto";
import { User, UserDocument } from "../users/user.schema";

interface RefreshPayload {
    sub: string;
    role: string;
    tokenType: string;
    jti: string;
    exp: number;
}

@Injectable()
export class RefreshSessionService {
    constructor(
        @InjectModel(Refresh.name) private model: Model<RefreshDocument>,
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        private jwtService: JwtService,
        private configService: ConfigService
    ) { }

    async saveSession(
        refreshToken: string,
        userId: Types.ObjectId,
        jti: string
    ) {
        if (!refreshToken) {
            throw new BadRequestException('Token not received')
        }

        const decoded = this.jwtService.decode<{ exp?: unknown }>(refreshToken);

        if (
            !decoded ||
            typeof decoded !== 'object' ||
            typeof decoded.exp !== 'number' ||
            !Number.isFinite(decoded.exp)
        ) {
            throw new BadRequestException('Invalid refresh token')
        }

        const hashedRefreshToken = await argon2.hash(refreshToken, {
            type: argon2.argon2id,
        });

        return await this.model.create({
            tokenHash: hashedRefreshToken,
            userId,
            jti,
            expiresAt: new Date(decoded.exp * 1000),
            revokedAt: null
        })
    }

    async revokeSession(jti: string, userId: Types.ObjectId) {

        const session = await this.model.findOneAndUpdate(
            {
                jti,
                userId,
                revokedAt: null,
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    revokedAt: new Date()
                }
            },
            {
                new: true
            }
        )

        if (!session) {
            throw new UnauthorizedException(
                'Session already revoked or expired',
            );
        }
    }

    async refreshSession(currentRefreshToken: string) {

        let decoded: RefreshPayload;

        try {
            decoded = await this.jwtService.verifyAsync<RefreshPayload>(
                currentRefreshToken,
                {
                    secret: this.configService.getOrThrow<string>(
                        'REFRESH_TOKEN_SECRET',
                    ),
                },
            );
        } catch {
            throw new UnauthorizedException(
                'Invalid or expired refresh token',
            );
        }

        if (
            decoded.tokenType !== 'refresh' ||
            typeof decoded.sub !== 'string' ||
            typeof decoded.jti !== 'string' ||
            !decoded.jti
        ) {
            throw new UnauthorizedException(
                'Invalid refresh token',
            );
        }

        // const session = await this.model.findOne({ jti: decoded.jti });
        const session = await this.model.findOne({
            jti: decoded.jti,
            userId: decoded.sub,
            revokedAt: null,
            expiresAt: { $gt: new Date() },
        });


        if (!session) {
            throw new BadRequestException("Invalid refresh token");
        }

        const verify = await argon2.verify(session.tokenHash, currentRefreshToken);

        if (!verify) {
            throw new BadRequestException("Invalid refresh token")
        }

        await this.revokeSession(decoded.jti, session.userId);

        const user = await this.userModel.findOne({
            _id: session.userId
        })

        if (!user) {
            throw new UnauthorizedException("User no longer exists")
        }


        const payload = { sub: user?._id.toString(), role: user?.role }

        const refreshPayload = {
            ...payload,
            tokenType: 'refresh',
            jti: randomUUID()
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

        await this.saveSession(
            refreshToken,
            session.userId,
            refreshPayload.jti,
        );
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

    async logoutSession(refreshToken?: string) {
        if (!refreshToken) {
            return;
        }

        let decoded: {
            sub: string;
            jti: string;
            tokenType: string;
        };

        try {
            decoded = await this.jwtService.verifyAsync(
                refreshToken,
                {
                    secret: this.configService.getOrThrow<string>(
                        'REFRESH_TOKEN_SECRET',
                    ),
                },
            );
        } catch {
            // Invalid or expired token: logout still succeeds.
            return;
        }

        if (
            decoded.tokenType !== 'refresh' ||
            typeof decoded.sub !== 'string' ||
            !Types.ObjectId.isValid(decoded.sub) ||
            typeof decoded.jti !== 'string' ||
            !decoded.jti
        ) {
            return;
        }

        await this.model.updateOne(
            {
                jti: decoded.jti,
                userId: new Types.ObjectId(decoded.sub),
                revokedAt: null,
            },
            {
                $set: {
                    revokedAt: new Date(),
                },
            },
        );
    }
}