import { IsString, IsOptional, MaxLength } from 'class-validator';

export class BindDeviceDto {
  @IsString()
  machineHash: string;

  @IsString()
  @IsOptional()
  @MaxLength(128)
  deviceName?: string;

  @IsString()
  @IsOptional()
  clientPublicKey?: string;
}

export class VerifyDeviceDto {
  @IsString()
  machineHash: string;

  @IsString()
  nonce: string;

  @IsString()
  signature: string;
}
