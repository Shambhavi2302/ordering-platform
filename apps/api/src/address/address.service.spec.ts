import { Test, TestingModule } from '@nestjs/testing';
import { AddressService } from './address.service';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Address } from './address.schema';
import { AddressLabel } from './dto/create-address.dto';

describe('AddressService', () => {
  let service: AddressService;
  let addressModel: {
    countDocuments: jest.Mock;
    updateMany: jest.Mock;
    create: jest.Mock;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressService,
        {
          provide: getModelToken(Address.name),
          useValue: {
            countDocuments: jest.fn(),
            updateMany: jest.fn(),
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AddressService>(AddressService);
    addressModel = module.get(getModelToken(Address.name));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates the first address as the default', async () => {
    const userId = new Types.ObjectId();
    const dto = {
      label: AddressLabel.HOME,
      fullName: 'Test User',
      phone: '1234567890',
      addressLine1: '1 Main Street',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
    };
    const createdAddress = { _id: new Types.ObjectId(), userId, ...dto };
    addressModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(0),
    });
    addressModel.create.mockResolvedValue(createdAddress);

    await expect(
      service.createAddress(userId.toString(), dto),
    ).resolves.toBe(createdAddress);
    expect(addressModel.create).toHaveBeenCalledWith({
      ...dto,
      userId,
      isDefault: true,
    });
  });
});
