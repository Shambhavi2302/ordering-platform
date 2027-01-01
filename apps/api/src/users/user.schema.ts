import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

export type UserDocument = User & Document;

@Schema()
export class User{
    @Prop({required:true})
    name:string;

    @Prop({required:true, unique:true, trim:true, lowercase:true})
    email:string;

    @Prop({required:true})
    password:string;

    @Prop({
        type:String,
        enum:['CUSTOMER','ADMIN'],
        default:'CUSTOMER'
    })
    role:string
}

export const UserSchema=SchemaFactory.createForClass(User);