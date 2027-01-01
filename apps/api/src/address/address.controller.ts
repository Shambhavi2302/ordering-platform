import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AddressService } from './address.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateAddressDto } from './dto/create-address.dto';
import type { Request } from 'express';

@Controller('address')
export class AddressController {
    constructor(private addressService:AddressService){}

    @Post('/')
    @UseGuards(JwtAuthGuard)
    createAddress(
        @Req() req: Request & { user: { sub: string } },
        @Body() dto: CreateAddressDto,
    ){
        return this.addressService.createAddress(req.user.sub, dto);
    }

    @Get('/')
    @UseGuards(JwtAuthGuard)
    getAddresses(@Req() req: Request & { user: { sub: string } }){
        return this.addressService.getAddresses(req.user.sub);
    }
}
