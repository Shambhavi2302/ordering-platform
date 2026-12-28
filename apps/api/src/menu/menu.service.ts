import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Menu, MenuDocument } from './menu.schema';
import { Model, Types } from 'mongoose';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { CloudinaryService } from './cloudinary.service';
import { MenuQueryDto } from './dto/menu-query.dto';

export interface PaginatedMenuResult {
    data: Menu[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

@Injectable()
export class MenuService {
    constructor(
        @InjectModel(Menu.name) private model: Model<MenuDocument>,
        private cloudinaryService: CloudinaryService,
    ) { }

    async getMenuItemById(menuItemId:string){
        this.validateId(menuItemId);

        const menuItem = await this.model.findById(menuItemId).exec();

        if (!menuItem) {
            throw new NotFoundException('Menu item not found');
        }

        return menuItem;

    }

    async getMenu(query: MenuQueryDto): Promise<PaginatedMenuResult> {
        const {
            search,
            category,
            available,
            isVeg,
            minPrice,
            maxPrice,
            page,
            limit,
        } = query;

        if (
            minPrice !== undefined &&
            maxPrice !== undefined &&
            minPrice > maxPrice
        ) {
            throw new BadRequestException('minPrice cannot be greater than maxPrice');
        }

        const escapedSearch = search?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const filter = {
            ...(escapedSearch
              ? { name: { $regex: escapedSearch, $options: 'i' } }
              : {}),
            ...(category ? { category } : {}),
            ...(available !== undefined ? { available } : {}),
            ...(isVeg !== undefined ? { isVeg } : {}),
            ...(minPrice !== undefined || maxPrice !== undefined
              ? {
                  price: {
                    ...(minPrice !== undefined ? { $gte: minPrice } : {}),
                    ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
                  },
                }
              : {}),
        };

        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.model.find(filter).sort({ _id: 1 }).skip(skip).limit(limit).exec(),
            this.model.countDocuments(filter).exec(),
        ]);

        return {
            data,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async addMenuItem(
        createMenuDto: CreateMenuDto,
        image?: Buffer,
    ): Promise<Menu> {
        const imageUrl = await this.uploadImage(
            image,
            createMenuDto.imageSourceUrl,
        );
        const menuData = Object.assign({}, createMenuDto);
        delete menuData.imageSourceUrl;

        const menuItem = Object.assign({}, menuData, imageUrl ? { imageUrl } : {});

        return this.model.create(menuItem);
    }

    async updateMenuItem(
        id: string,
        updateMenuDto: UpdateMenuDto,
        image?: Buffer,
    ): Promise<Menu> {
        this.validateId(id);

        const imageUrl = await this.uploadImage(
            image,
            updateMenuDto.imageSourceUrl,
        );
        const menuData = Object.assign({}, updateMenuDto);
        delete menuData.imageSourceUrl;

        const update = Object.assign({}, menuData, imageUrl ? { imageUrl } : {});
        const menuItem = await this.model
            .findByIdAndUpdate(id, update, {
                new: true,
                runValidators: true,
            })
            .exec();

        if (!menuItem) {
            throw new NotFoundException('Menu item not found');
        }

        return menuItem;
    }

    async deleteMenuItem(id: string): Promise<Menu> {
        this.validateId(id);

        const menuItem = await this.model.findByIdAndDelete(id).exec();

        if (!menuItem) {
            throw new NotFoundException('Menu item not found');
        }

        return menuItem;
    }

    private validateId(id: string): void {
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestException('Invalid menu item id');
        }
    }

    private async uploadImage(
        image?: Buffer,
        imageSourceUrl?: string,
    ): Promise<string | undefined> {
        if (image && imageSourceUrl) {
            throw new BadRequestException(
                'Provide either an image file or imageSourceUrl, not both',
            );
        }

        if (image) {
            return this.cloudinaryService.uploadMenuImage(image);
        }

        if (imageSourceUrl) {
            return this.cloudinaryService.uploadMenuImageFromUrl(imageSourceUrl);
        }

        return undefined;
    }
}
