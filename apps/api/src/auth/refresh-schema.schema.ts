import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Schema as MongooseSchema, Types } from "mongoose";
import { User } from "../users/user.schema";

export type RefreshDocument = Refresh & Document;

@Schema()
export class Refresh {
    @Prop({ type: MongooseSchema.Types.ObjectId, ref: User.name, required: true })
    userId: Types.ObjectId;

    @Prop({ required: true })
    tokenHash: string;

    @Prop({ required: true })
    expiresAt: Date;

    @Prop({ type: Date, default: null })
    revokedAt: Date | null;

    @Prop({ required: true, unique: true, index: true })
    jti: string;
}

export const RefreshSchema = SchemaFactory.createForClass(Refresh);