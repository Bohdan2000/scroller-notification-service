import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationCategory } from '@prisma/client';

export class NotificationResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;
  @ApiProperty() body: string;

  @ApiPropertyOptional({ nullable: true }) imageUrl: string | null;
  @ApiPropertyOptional({ nullable: true }) deepLink: string | null;
  @ApiPropertyOptional({ nullable: true }) actorId: string | null;

  @ApiProperty({ type: Object }) data: Record<string, unknown>;

  @ApiProperty({ enum: NotificationCategory }) category: NotificationCategory;
  @ApiProperty() isRead: boolean;
  @ApiPropertyOptional({ nullable: true }) readAt: Date | null;
  @ApiProperty() createdAt: Date;
}

export class NotificationListResponseDto {
  @ApiProperty({ type: [NotificationResponseDto] })
  data: NotificationResponseDto[];

  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty({ description: 'Total unread count for badge display' })
  unreadCount: number;
}
