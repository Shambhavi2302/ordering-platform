import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { MenuService } from './menu.service';
import { Roles } from '../common/decorators/roles.decorators';
import { Role } from '../auth/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MenuQueryDto } from './dto/menu-query.dto';

const imageUploadOptions: MulterOptions = {
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(
        new BadRequestException('Only JPEG, PNG, and WebP images are allowed'),
        false,
      );
      return;
    }

    callback(null, true);
  },
};

interface UploadedMenuImage {
  buffer: Buffer;
}

@Controller('menu')
export class MenuController {
  constructor(private menuService: MenuService) { }

  @Get('/')
  async getMenu(
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    query: MenuQueryDto,
  ) {
    return await this.menuService.getMenu(query);
  }

  @Post('/')
  @Roles(Role.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'price', 'category', 'available', 'isVeg'],
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        price: { type: 'number' },
        category: { type: 'string' },
        available: { type: 'boolean' },
        isVeg: { type: 'boolean' },
        image: { type: 'string', format: 'binary' },
        imageSourceUrl: { type: 'string', format: 'uri' },
      },
    },
  })
  async addMenuItem(
    @Body() createMenuDto: CreateMenuDto,
    @UploadedFile() image?: UploadedMenuImage,
  ) {
    return await this.menuService.addMenuItem(createMenuDto, image?.buffer);
  }

  @Get(':id')
  async getMenuItemById(@Param('id') id: string) {
    return await this.menuService.getMenuItemById(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        price: { type: 'number' },
        category: { type: 'string' },
        available: { type: 'boolean' },
        isVeg: { type: 'boolean' },
        image: { type: 'string', format: 'binary' },
        imageSourceUrl: { type: 'string', format: 'uri' },
      },
    },
  })
  async updateMenuItem(
    @Param('id') id: string,
    @Body() updateMenuDto: UpdateMenuDto,
    @UploadedFile() image?: UploadedMenuImage,
  ) {
    return await this.menuService.updateMenuItem(
      id,
      updateMenuDto,
      image?.buffer,
    );
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  async deleteMenuItem(@Param('id') id: string) {
    return await this.menuService.deleteMenuItem(id);
  }
}
