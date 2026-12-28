import { IsNotEmpty, IsString } from "class-validator";

export class LoginUserdto{
    @IsNotEmpty()
    @IsString()
    email:string;

    @IsString()
    @IsNotEmpty()
    password:string;
}