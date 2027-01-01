import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { OrderType } from './dto/create-order.dto';

@Schema({ _id: false })
export class OrderItem {
    @Prop({ required: true, type: MongooseSchema.Types.ObjectId, ref: 'Menu' })
    menuItemId: Types.ObjectId;

    @Prop({ required: true })
    menuItemName: string;

    @Prop({ required: true, min: 0 })
    unitPrice: number;

    @Prop({ required: true, min: 1 })
    quantity: number;
}

const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

export type OrderDocument = HydratedDocument<Order>;

@Schema()
export class Order {
    @Prop({ required: true, type: MongooseSchema.Types.ObjectId, ref: 'User' })
    customerId: Types.ObjectId;

    @Prop({ required: true })
    idempotencyKey: string;

    @Prop({ required: true })
    requestHash: string;

    @Prop({ required: true, type: [OrderItemSchema] })
    items: OrderItem[];

    @Prop({ required: true, min: 0 })
    totalPrice: number;

    @Prop({ required: true, type: String, enum: Object.values(OrderType) })
    orderType: OrderType;

    @Prop({ maxlength: 500 })
    specialInstructions?: string;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.index(
    { customerId: 1, idempotencyKey: 1 },
    { unique: true },
);
