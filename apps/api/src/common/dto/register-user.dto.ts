import { IsEmail, IsNotEmpty, IsString, Min, MinLength } from "class-validator";

export class RegisterUserDto{
    @IsString()
    @IsNotEmpty()
    name:string;

    @IsEmail()
    email:string;

    @IsString()
    @MinLength(6)
    password:string;
}