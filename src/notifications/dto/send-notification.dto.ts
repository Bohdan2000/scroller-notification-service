import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

/**
 * Internal DTO — used by service-to-service calls via /internal/notifications/send.
 * `data` contains Handlebars template variables (actorName, videoTitle, etc.).
 */
export class SendNotificationDto {
  @ApiProperty({ description: 'Recipient user ID (JWT sub)' })
  @IsString()
  userId: string;

  @ApiProperty({
    description: 'Template key (must exist in notification_templates)',
    example: 'new_like',
  })
  @IsString()
  @MaxLength(64)
  templateKey: string;

  @ApiPropertyOptional({ description: 'Actor user ID (who triggered this event)' })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiProperty({
    description: 'Template variables used to render title/body/deepLink',
    example: { actorName: 'Alice', videoTitle: 'Docker security', videoId: 'abc-123' },
  })
  @IsObject()
  data: Record<string, string>;
}
