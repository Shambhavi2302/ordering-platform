import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Cart } from './cart.schema';
import { CartService } from './cart.service';

describe('CartService', () => {
  let service: CartService;
  let cartModel: { findOne: jest.Mock; create: jest.Mock };

  function queryWithResult(result: unknown) {
    const query = {
      exec: jest.fn().mockResolvedValue(result),
      populate: jest.fn(),
    };
    query.populate.mockReturnValue(query);
    return query;
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        {
          provide: getModelToken(Cart.name),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
    cartModel = module.get(getModelToken(Cart.name));
  });

  it('creates a user cart with its first item', async () => {
    const userId = new Types.ObjectId();
    const menuItemId = new Types.ObjectId();
    const cart = {
      userId,
      items: [{ menuItemId, quantity: 2 }],
    };
    cartModel.findOne
      .mockReturnValueOnce(queryWithResult(null))
      .mockReturnValueOnce(queryWithResult(cart));
    cartModel.create.mockResolvedValue(cart);

    await expect(
      service.addToCart(userId.toString(), {
        menuItemId: menuItemId.toString(),
        quantity: 2,
      }),
    ).resolves.toBe(cart);

    expect(cartModel.create).toHaveBeenCalledWith({
      userId,
      items: [{ menuItemId, quantity: 2 }],
    });
  });

  it('increments an existing item quantity for that user', async () => {
    const userId = new Types.ObjectId();
    const menuItemId = new Types.ObjectId();
    const existingItem = { menuItemId, quantity: 1 };
    const cart = {
      userId,
      items: [existingItem],
      save: jest.fn().mockResolvedValue(undefined),
    };
    cartModel.findOne
      .mockReturnValueOnce(queryWithResult(cart))
      .mockReturnValueOnce(queryWithResult(cart));

    await service.addToCart(userId.toString(), {
      menuItemId: menuItemId.toString(),
      quantity: 2,
    });

    expect(existingItem.quantity).toBe(3);
    expect(cart.save).toHaveBeenCalled();
  });
});
