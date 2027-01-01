import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { createHash } from 'crypto';
import { Types } from 'mongoose';
import { Menu } from '../menu/menu.schema';
import { CreateOrderDto, OrderType } from './dto/create-order.dto';
import { Order } from './orders.schema';
import { OrdersService } from './orders.service';
import { CartService } from '../cart/cart.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let orderModel: { findOne: jest.Mock; create: jest.Mock };
  let menuModel: { find: jest.Mock };
  let cartService: { clearCart: jest.Mock };

  const customerId = new Types.ObjectId();
  const menuItemId = new Types.ObjectId();
  const menuItem = {
    _id: menuItemId,
    name: 'Soup',
    price: 12.5,
    available: true,
  };
  const createOrderDto: CreateOrderDto = {
    items: [{ menuItemId: menuItemId.toString(), quantity: 2 }],
    orderType: OrderType.PICKUP,
  };

  beforeEach(async () => {
    orderModel = { findOne: jest.fn(), create: jest.fn() };
    menuModel = { find: jest.fn() };
    cartService = { clearCart: jest.fn() };
    orderModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    menuModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([menuItem]),
    });
    orderModel.create.mockResolvedValue({});

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getModelToken(Order.name), useValue: orderModel },
        { provide: getModelToken(Menu.name), useValue: menuModel },
        { provide: CartService, useValue: cartService },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('stores menu references and order-time item details', async () => {
    await service.createOrder(customerId, 'request-1', createOrderDto);

    expect(orderModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [{
          menuItemId,
          menuItemName: 'Soup',
          unitPrice: 12.5,
          quantity: 2,
        }],
        totalPrice: 25,
        orderType: OrderType.PICKUP,
      }),
    );
  });

  it('rejects unavailable menu items', async () => {
    menuModel.find.mockReturnValue({
      exec: jest.fn().mockResolvedValue([]),
    });

    await expect(
      service.createOrder(customerId, 'request-1', createOrderDto),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(orderModel.create).not.toHaveBeenCalled();
  });

  it('returns the concurrent request result for the same idempotency key', async () => {
    const requestHash = createHash('sha256')
      .update(JSON.stringify(createOrderDto))
      .digest('hex');
    const existingOrder = { requestHash };
    orderModel.findOne
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) })
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(existingOrder) });
    orderModel.create.mockRejectedValue(Object.assign(new Error(), { code: 11000 }));

    await expect(
      service.createOrder(customerId, 'request-1', createOrderDto),
    ).resolves.toBe(existingOrder);
  });

  it('rejects reuse of an idempotency key for a different request', async () => {
    orderModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ requestHash: 'different-hash' }),
    });

    await expect(
      service.createOrder(customerId, 'request-1', createOrderDto),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(menuModel.find).not.toHaveBeenCalled();
  });
});
