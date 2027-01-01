import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SetCartItemQuantityDto } from './dto/set-cart-item-quantity.dto';
import type { Request } from 'express';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
    constructor(private readonly cartService: CartService) { }

    @Post()
    addToCart(
        @Req() req: Request & { user: { sub: string } },
        @Body() addCartItemDto: AddCartItemDto,
    ) {
        return this.cartService.addToCart(req.user.sub, addCartItemDto);
    }

    @Get()
    getCartItems(@Req() req: Request & { user: { sub: string } }) {
        return this.cartService.getItems(req.user.sub);
    }

    @Patch(':menuItemId')
    setItemQuantity(
        @Req() req: Request & { user: { sub: string } },
        @Param('menuItemId') menuItemId: string,
        @Body() dto: SetCartItemQuantityDto,
    ) {
        return this.cartService.setItemQuantity(
            req.user.sub,
            menuItemId,
            dto.quantity,
        );
    }

    @Delete('/')
    clearCart(@Req() req: Request & { user: { sub: string } }) {
        return this.cartService.clearCart(req.user.sub);
    }
}
