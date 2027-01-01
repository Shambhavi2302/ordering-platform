import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export enum AddressLabel {
  HOME = 'Home',
  WORK = 'Work',
  OTHER = 'Other',
}

export class CreateAddressDto {
  @IsEnum(AddressLabel)
  label: AddressLabel;

  @IsString()
  @MaxLength(100)
  fullName: string;

  @IsString()
  @MaxLength(30)
  phone: string;

  @IsString()
  @MaxLength(200)
  addressLine1: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  addressLine2?: string;

  @IsString()
  @MaxLength(100)
  city: string;

  @IsString()
  @MaxLength(100)
  state: string;

  @IsString()
  @MaxLength(20)
  postalCode: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}