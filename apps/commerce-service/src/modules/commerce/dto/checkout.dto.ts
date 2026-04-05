import { IsString, IsEmail, IsOptional, ValidateNested, IsArray, IsUUID, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ShippingAddressDto {
  @IsString() name: string;
  @IsString() surname: string;
  @IsString() phone: string;
  @IsString() state: string;
  @IsString() municipality: string;
  @IsString() street: string;
  @IsString() colony: string;
  @IsString() zip: string;
  @IsOptional() @IsString() notes?: string;
}

export class CheckoutItemDto {
  @IsUUID() productId: string;
  @IsInt() @Min(1) quantity: number;
}

export class CheckoutBundleDto {
  @IsUUID() bundleId: string;
  @IsInt() @Min(1) quantity: number;
}

export class CheckoutDto {
  @ValidateNested() @Type(() => ShippingAddressDto)
  shippingAddress: ShippingAddressDto;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CheckoutItemDto)
  items?: CheckoutItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CheckoutBundleDto)
  bundleItems?: CheckoutBundleDto[];
}

/** Guest checkout — same as CheckoutDto but requires a valid email */
export class GuestCheckoutDto extends CheckoutDto {
  @IsEmail() guestEmail: string;
}

export class CaptureGuestPaymentDto {
  @IsEmail() guestEmail: string;
}
