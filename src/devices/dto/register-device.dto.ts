import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { Platform } from '@prisma/client';

export class RegisterDeviceDto {
  @ApiProperty({ description: 'FCM registration token', example: 'fG3k...' })
  @IsString()
  @MaxLength(4096)
  token: string;

  @ApiProperty({ enum: Platform, example: 'ios' })
  @IsEnum(Platform)
  platform: Platform;

  @ApiPropertyOptional({ description: 'Unique device identifier', example: 'iPhone14Pro-UUID' })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  deviceId?: string;

  @ApiPropertyOptional({ description: 'App version string', example: '1.4.2' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  appVersion?: string;
}
