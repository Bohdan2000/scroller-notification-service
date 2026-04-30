import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Platform } from '@prisma/client';

export class DeviceResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'fG3k...' })
  token: string;

  @ApiProperty({ enum: Platform, example: 'ios' })
  platform: Platform;

  @ApiPropertyOptional({ example: 'iPhone14Pro-UUID' })
  deviceId: string | null;

  @ApiPropertyOptional({ example: '1.4.2' })
  appVersion: string | null;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;
}
