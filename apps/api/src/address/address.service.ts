import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Address, AddressDocument } from './address.schema';
import { CreateAddressDto } from './dto/create-address.dto';

@Injectable()
export class AddressService {
    constructor(
        @InjectModel(Address.name)
        private readonly addressModel: Model<AddressDocument>,
    ) { }

    async createAddress(userId: string, dto: CreateAddressDto) {
        if (!Types.ObjectId.isValid(userId)) {
            throw new BadRequestException('Invalid user id');
        }

        const userObjectId = new Types.ObjectId(userId);
        const addressCount = await this.addressModel.countDocuments({
            userId: userObjectId,
        }).exec();
        const isDefault = dto.isDefault ?? addressCount === 0;

        if (isDefault && addressCount > 0) {
            await this.addressModel.updateMany(
                { userId: userObjectId, isDefault: true },
                { $set: { isDefault: false } },
            ).exec();
        }

        return this.addressModel.create({
            ...dto,
            userId: userObjectId,
            isDefault,
        });
    }


    async getAddresses(userId: string) {
        if (!Types.ObjectId.isValid(userId)) {
            throw new BadRequestException('Invalid user id');
        }
        return this.addressModel
            .find({ userId: new Types.ObjectId(userId) })
            .sort({ isDefault: -1, createdAt: -1 })
            .exec();
    }
}
