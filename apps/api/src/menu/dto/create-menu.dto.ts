import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

const transformBoolean = ({ value }: { value: unknown }) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
};

export class CreateMenuDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  price: number;

  @IsString()
  category: string;

  @Transform(transformBoolean)
  @IsBoolean()
  available: boolean;

  @Transform(transformBoolean)
  @IsBoolean()
  isVeg: boolean;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  imageSourceUrl?: string;
}
