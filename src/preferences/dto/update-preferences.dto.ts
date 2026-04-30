import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdatePreferencesDto {
  @ApiPropertyOptional({ description: 'Master push toggle' })
  @IsOptional()
  @IsBoolean()
  pushEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Master in-app toggle' })
  @IsOptional()
  @IsBoolean()
  inAppEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushNewFollower?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushNewLike?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushNewComment?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushNewMessage?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushMentions?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushVideoProcessed?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pushSystem?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  inAppNewFollower?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  inAppNewLike?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  inAppNewComment?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  inAppMentions?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  inAppSystem?: boolean;

  @ApiPropertyOptional({ description: 'Enable quiet hours' })
  @IsOptional()
  @IsBoolean()
  quietHoursEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Quiet hours start (UTC hour 0-23)', minimum: 0, maximum: 23 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(23)
  quietHoursStart?: number;

  @ApiPropertyOptional({ description: 'Quiet hours end (UTC hour 0-23)', minimum: 0, maximum: 23 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(23)
  quietHoursEnd?: number;

  @ApiPropertyOptional({ description: 'IANA timezone string', example: 'Europe/Kyiv' })
  @IsOptional()
  @IsString()
  timezone?: string;
}
