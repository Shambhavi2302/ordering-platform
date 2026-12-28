import {
    IsArray,
    ArrayMinSize,
    ValidateNested,
    IsEnum,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderItemDto } from './order-item.dto';

export enum OrderType {
    DELIVERY = 'delivery',
    PICKUP = 'pickup',
}

export class CreateOrderDto {
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => OrderItemDto)
    items: OrderItemDto[];

    @IsEnum(OrderType)
    orderType: OrderType;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    specialInstructions?: string;
}