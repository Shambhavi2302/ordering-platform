import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class LoginUserdto{
    @IsEmail()
    email:string;

    @IsString()
    @IsNotEmpty()
    password:string;
}