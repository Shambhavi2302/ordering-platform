import { IsInt, IsMongoId, Min } from "class-validator";

export class AddCartItemDto {

    @IsMongoId()
    menuItemId: string;

    @IsInt()
    @Min(1)
    quantity: number;
}