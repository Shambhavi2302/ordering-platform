import { BadRequestException, Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { Types } from 'mongoose';

@Controller('orders')
export class OrdersController {
    constructor(private orderService:OrdersService){}

    @Post('/')
    @UseGuards(JwtAuthGuard)
    async createOrder(@Req() req: Request & { user: { sub: string } },@Headers('idempotency-key') idempotencyKey:string,@Body() dto:CreateOrderDto){
        if(!idempotencyKey){
            throw new BadRequestException("Idempotency key is required");
        }
        return this.orderService.createOrder(new Types.ObjectId(req.user.sub),idempotencyKey,dto)
    }
}
