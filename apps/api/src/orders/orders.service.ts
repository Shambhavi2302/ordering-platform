import {
    BadRequestException,
    ConflictException,
    Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { createHash } from 'crypto';
import { Menu, MenuDocument } from '../menu/menu.schema';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderDocument } from './orders.schema';
import { Cart, CartDocument } from '../cart/cart.schema';
import { CartService } from '../cart/cart.service';

@Injectable()
export class OrdersService {
    constructor(
        @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
        @InjectModel(Menu.name) private readonly menuModel: Model<MenuDocument>,
        private cartService:CartService
    ) { }

    async createOrder(
        customerId: Types.ObjectId,
        idempotencyKey: string,
        createOrderDto: CreateOrderDto,
    ): Promise<OrderDocument> {
        const requestHash = createHash('sha256')
            .update(JSON.stringify(createOrderDto))
            .digest('hex');
        const orderKey = { customerId, idempotencyKey };

        const existingOrder = await this.orderModel.findOne(orderKey).exec();
        if (existingOrder) {
            const matchingOrder = this.getMatchingOrder(existingOrder, requestHash);
            await this.cartService.clearCart(customerId.toString());
            return matchingOrder;
        }

        if (createOrderDto.items.some(({ menuItemId }) => !Types.ObjectId.isValid(menuItemId))) {
            throw new BadRequestException('Invalid menu item id');
        }

        const menuItems = await this.menuModel.find({
            _id: { $in: createOrderDto.items.map(({ menuItemId }) => menuItemId) },
            available: true,
        }).exec();
        const menuItemsById = new Map(
            menuItems.map((menuItem) => [menuItem._id.toString(), menuItem]),
        );
        const items = createOrderDto.items.map(({ menuItemId, quantity }) => {
            const menuItem = menuItemsById.get(menuItemId);
            if (!menuItem) {
                throw new BadRequestException(
                    'One or more menu items are invalid or unavailable',
                );
            }

            return {
                menuItemId: menuItem._id,
                menuItemName: menuItem.name,
                unitPrice: menuItem.price,
                quantity,
            };
        });
        const totalPrice = Number(
            items
                .reduce((total, item) => total + item.unitPrice * item.quantity, 0)
                .toFixed(2),
        );

        try {
            const createdOrder = await this.orderModel.create({
                customerId,
                idempotencyKey,
                requestHash,
                items,
                totalPrice,
                orderType: createOrderDto.orderType,
                specialInstructions: createOrderDto.specialInstructions,
            });
            await this.cartService.clearCart(customerId.toString());
            return createdOrder;
        } catch (error) {
            if (!isDuplicateKeyError(error)) {
                throw error;
            }

            const orderCreatedByConcurrentRequest = await this.orderModel
                .findOne(orderKey)
                .exec();
            if (!orderCreatedByConcurrentRequest) {
                throw error;
            }

            await this.cartService.clearCart(customerId.toString());
            return this.getMatchingOrder(orderCreatedByConcurrentRequest, requestHash);
        }
    }

    private getMatchingOrder(
        existingOrder: OrderDocument,
        requestHash: string,
    ): OrderDocument {
        if (requestHash !== existingOrder.requestHash) {
            throw new ConflictException(
                'Idempotency key already used for another request',
            );
        }
        return existingOrder;
    }
}

function isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object'
        && error !== null
        && 'code' in error
        && error.code === 11000;
}
