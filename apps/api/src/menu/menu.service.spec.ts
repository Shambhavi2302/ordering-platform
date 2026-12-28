import { Test, TestingModule } from '@nestjs/testing';
import { MenuService } from './menu.service';
import { getModelToken } from '@nestjs/mongoose';
import { Menu } from './menu.schema';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service';

describe('MenuService', () => {
  let service: MenuService;
  let model: {
    create: jest.Mock;
    find: jest.Mock;
    countDocuments: jest.Mock;
    findByIdAndUpdate: jest.Mock;
    findByIdAndDelete: jest.Mock;
  };
  let cloudinaryService: {
    uploadMenuImage: jest.Mock;
    uploadMenuImageFromUrl: jest.Mock;
  };

  beforeEach(async () => {
    model = {
      create: jest.fn(),
      find: jest.fn(),
      countDocuments: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findByIdAndDelete: jest.fn(),
    };
    cloudinaryService = {
      uploadMenuImage: jest.fn(),
      uploadMenuImageFromUrl: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MenuService,
        { provide: getModelToken(Menu.name), useValue: model },
        { provide: CloudinaryService, useValue: cloudinaryService },
      ],
    }).compile();

    service = module.get<MenuService>(MenuService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('filters menu items and returns pagination metadata', async () => {
    const items = [{ name: 'Veg pizza' }];
    const execFind = jest.fn().mockResolvedValue(items);
    const execCount = jest.fn().mockResolvedValue(24);
    const queryBuilder = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: execFind,
    };
    model.find.mockReturnValue(queryBuilder);
    model.countDocuments.mockReturnValue({ exec: execCount });

    await expect(
      service.getMenu({
        search: 'pizza',
        category: 'Pizza',
        available: true,
        isVeg: true,
        minPrice: 5,
        maxPrice: 20,
        page: 2,
        limit: 10,
      }),
    ).resolves.toEqual({
      data: items,
      pagination: { total: 24, page: 2, limit: 10, totalPages: 3 },
    });

    const expectedFilter = {
      name: { $regex: 'pizza', $options: 'i' },
      category: 'Pizza',
      available: true,
      isVeg: true,
      price: { $gte: 5, $lte: 20 },
    };
    expect(model.find).toHaveBeenCalledWith(expectedFilter);
    expect(model.countDocuments).toHaveBeenCalledWith(expectedFilter);
    expect(queryBuilder.skip).toHaveBeenCalledWith(10);
    expect(queryBuilder.limit).toHaveBeenCalledWith(10);
  });

  it('rejects a minimum price greater than the maximum price', async () => {
    await expect(
      service.getMenu({
        minPrice: 20,
        maxPrice: 10,
        page: 1,
        limit: 10,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(model.find).not.toHaveBeenCalled();
  });

  it('creates a menu item from the supplied data', async () => {
    const createMenuDto = {
      name: 'Soup',
      price: 5,
      category: 'soup',
      available: true,
      isVeg: true,
    };
    const menuItem = { ...createMenuDto, _id: 'menu-id' };
    model.create.mockResolvedValue(menuItem);

    await expect(service.addMenuItem(createMenuDto)).resolves.toBe(menuItem);
    expect(model.create).toHaveBeenCalledWith(createMenuDto);
  });

  it('uploads the image and stores only its Cloudinary URL', async () => {
    const createMenuDto = {
      name: 'Soup',
      price: 5,
      category: 'soup',
      available: true,
      isVeg: true,
    };
    const image = Buffer.from('image bytes');
    const imageUrl = 'https://res.cloudinary.com/demo/menu/soup.jpg';
    const menuItem = { ...createMenuDto, imageUrl };
    cloudinaryService.uploadMenuImage.mockResolvedValue(imageUrl);
    model.create.mockResolvedValue(menuItem);

    await expect(service.addMenuItem(createMenuDto, image)).resolves.toBe(
      menuItem,
    );
    expect(cloudinaryService.uploadMenuImage).toHaveBeenCalledWith(image);
    expect(model.create).toHaveBeenCalledWith({ ...createMenuDto, imageUrl });
  });

  it('imports a public image URL and stores only the Cloudinary URL', async () => {
    const sourceUrl = 'https://example.com/soup.jpg';
    const cloudinaryUrl = 'https://res.cloudinary.com/demo/menu/soup.jpg';
    const createMenuDto = {
      name: 'Soup',
      price: 5,
      category: 'soup',
      available: true,
      isVeg: true,
      imageSourceUrl: sourceUrl,
    };
    const menuItem = {
      name: 'Soup',
      price: 5,
      category: 'soup',
      available: true,
      isVeg: true,
      imageUrl: cloudinaryUrl,
    };
    cloudinaryService.uploadMenuImageFromUrl.mockResolvedValue(cloudinaryUrl);
    model.create.mockResolvedValue(menuItem);

    await expect(service.addMenuItem(createMenuDto)).resolves.toBe(menuItem);
    expect(cloudinaryService.uploadMenuImageFromUrl).toHaveBeenCalledWith(
      sourceUrl,
    );
    expect(model.create).toHaveBeenCalledWith({
      name: 'Soup',
      price: 5,
      category: 'soup',
      available: true,
      isVeg: true,
      imageUrl: cloudinaryUrl,
    });
  });

  it('rejects requests containing both an image file and image URL', async () => {
    const createMenuDto = {
      name: 'Soup',
      price: 5,
      category: 'soup',
      available: true,
      isVeg: true,
      imageSourceUrl: 'https://example.com/soup.jpg',
    };

    await expect(
      service.addMenuItem(createMenuDto, Buffer.from('image bytes')),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(cloudinaryService.uploadMenuImage).not.toHaveBeenCalled();
    expect(cloudinaryService.uploadMenuImageFromUrl).not.toHaveBeenCalled();
    expect(model.create).not.toHaveBeenCalled();
  });

  it('updates a menu item and enables schema validators', async () => {
    const menuItem = { _id: '0123456789abcdef01234567', name: 'Soup' };
    const exec = jest.fn().mockResolvedValue(menuItem);
    model.findByIdAndUpdate.mockReturnValue({ exec });

    await expect(
      service.updateMenuItem(menuItem._id, { name: 'New soup' }),
    ).resolves.toBe(menuItem);
    expect(model.findByIdAndUpdate).toHaveBeenCalledWith(
      menuItem._id,
      { name: 'New soup' },
      { new: true, runValidators: true },
    );
  });

  it('rejects malformed ids before querying MongoDB', async () => {
    await expect(service.deleteMenuItem('not-an-id')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(model.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it('returns not found when updating a missing menu item', async () => {
    const exec = jest.fn().mockResolvedValue(null);
    model.findByIdAndUpdate.mockReturnValue({ exec });

    await expect(
      service.updateMenuItem('0123456789abcdef01234567', { name: 'Soup' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes an existing menu item', async () => {
    const menuItem = { _id: '0123456789abcdef01234567', name: 'Soup' };
    const exec = jest.fn().mockResolvedValue(menuItem);
    model.findByIdAndDelete.mockReturnValue({ exec });

    await expect(service.deleteMenuItem(menuItem._id)).resolves.toBe(menuItem);
  });
});
