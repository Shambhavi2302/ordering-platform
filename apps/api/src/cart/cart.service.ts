import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cart, CartDocument } from './cart.schema';
import { Model, Types } from 'mongoose';
import { AddCartItemDto } from './dto/add-cart-item.dto';

@Injectable()
export class CartService {
    constructor(@InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>) { }

    async addToCart(userId: string, addCartItemDto: AddCartItemDto) {
        const userObjectId = this.toObjectId(userId, 'user');
        const menuItemObjectId = this.toObjectId(addCartItemDto.menuItemId, 'menu item');
        let cart = await this.cartModel.findOne({ userId: userObjectId }).exec();

        if (!cart) {
            cart = await this.cartModel.create({
                userId: userObjectId,
                items: [{ menuItemId: menuItemObjectId, quantity: addCartItemDto.quantity }],
            });
        } else {
            const existingItem = cart.items.find((item) =>
                item.menuItemId.equals(menuItemObjectId),
            );

            if (existingItem) {
                existingItem.quantity += addCartItemDto.quantity;
            } else {
                cart.items.push({
                    menuItemId: menuItemObjectId,
                    quantity: addCartItemDto.quantity,
                });
            }
            await cart.save();
        }

        return this.getItems(userId);
    }

    async setItemQuantity(userId: string, menuItemId: string, quantity: number) {
        const userObjectId = this.toObjectId(userId, 'user');
        const menuItemObjectId = this.toObjectId(menuItemId, 'menu item');
        let cart = await this.cartModel.findOne({ userId: userObjectId }).exec();

        if (!cart) {
            if (quantity === 0) return this.getItems(userId);
            return this.addToCart(userId, { menuItemId, quantity });
        }

        const itemIndex = cart.items.findIndex((item) =>
            item.menuItemId.equals(menuItemObjectId),
        );

        if (quantity === 0) {
            if (itemIndex !== -1) cart.items.splice(itemIndex, 1);
        } else if (itemIndex === -1) {
            cart.items.push({ menuItemId: menuItemObjectId, quantity });
        } else {
            cart.items[itemIndex].quantity = quantity;
        }

        await cart.save();
        return this.getItems(userId);
    }

    async getItems(userId: string) {
        const userObjectId = this.toObjectId(userId, 'user');

        const cart = await this.cartModel
            .findOne({ userId: userObjectId })
            .populate('items.menuItemId', 'name price')
            .exec();

        return cart ?? { userId: userObjectId, items: [] };
    }

    async clearCart(userId:string){
        const userObjectId=this.toObjectId(userId,'user');
        return this.cartModel.findOneAndUpdate(
            { userId: userObjectId },
            { $set: { items: [] } },
            { new: true },
        ).exec();
    }

    private toObjectId(value: string, label: string): Types.ObjectId {
        if (!Types.ObjectId.isValid(value)) {
            throw new BadRequestException(`Invalid ${label} id`);
        }
        return new Types.ObjectId(value);
    }
}
