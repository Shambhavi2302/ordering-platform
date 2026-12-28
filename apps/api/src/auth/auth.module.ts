import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { RefreshSessionService } from './refresh-session.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Refresh, RefreshSchema } from './refresh-schema.schema';
import { User, UserSchema } from '../users/user.schema';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Module({
  imports: [
    UsersModule,
    JwtModule.register({}),
    MongooseModule.forFeature([{ name: Refresh.name, schema: RefreshSchema }, { name: User.name, schema: UserSchema }]),
  ],
  providers: [AuthService, RefreshSessionService, JwtAuthGuard],
  controllers: [AuthController],
  exports: [JwtAuthGuard, JwtModule]
})
export class AuthModule { }
