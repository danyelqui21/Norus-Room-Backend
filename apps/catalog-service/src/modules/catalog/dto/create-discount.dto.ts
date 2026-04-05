import {
  IsString, IsNumber, IsEnum, IsOptional, IsUUID,
  IsBoolean, IsDateString, MaxLength, Min, Max,
} from 'class-validator';
import { DiscountType, DiscountTarget } from '../entities/discount.entity';

export class CreateDiscountDto {
  @IsString()
  @MaxLength(150)
  name: string;

  @IsEnum(DiscountType)
  type: DiscountType;

  /** 0–100 for percentage; positive MXN amount for fixed */
  @IsNumber()
  @Min(0)
  @Max(999999)
  value: number;

  @IsEnum(DiscountTarget)
  targetType: DiscountTarget;

  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsUUID()
  bundleId?: string;

  @IsDateString()
  startsAt: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
