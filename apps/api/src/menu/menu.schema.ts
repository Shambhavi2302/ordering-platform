import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { IsNumber, IsPositive, Max, MaxLength, Min, MinLength } from "class-validator";

export type MenuDocument = Menu & Document;

@Schema()
export class Menu{
   @Prop({required:true})
   @MinLength(2)
   @MaxLength(80) 
   name:string;

   @Prop()
   @MaxLength(300)
   description:String;

   @Prop({required:true})
   @IsNumber()
   @IsPositive()
   price:number;

   @Prop({required:true})
   category:String;

   @Prop({required:true})
   available:Boolean;

   @Prop()
   imageUrl:String;

   @Prop()
   isVeg:Boolean;

}

export const MenuSchema=SchemaFactory.createForClass(Menu);