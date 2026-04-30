import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { ListNotificationsDto } from './dto/list-notifications.dto';
import {
  NotificationListResponseDto,
  NotificationResponseDto,
} from './dto/notification-response.dto';
import { JwtAccessGuard } from '../common/guards/jwt-access.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';

@ApiTags('notifications')
@ApiBearerAuth('access-token')
@UseGuards(JwtAccessGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated in-app notification inbox' })
  @ApiResponse({ status: 200, type: NotificationListResponseDto })
  list(
    @CurrentUser('sub') userId: string,
    @Query() query: ListNotificationsDto,
  ): Promise<NotificationListResponseDto> {
    return this.notificationsService.list(userId, query);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a single notification as read' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({ status: 200, type: NotificationResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto, description: 'NOTIF_011 — not your notification' })
  @ApiResponse({ status: 404, type: ErrorResponseDto, description: 'NOTIF_010 — not found' })
  markRead(
    @CurrentUser('sub') userId: string,
    @Param('id') notificationId: string,
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.markRead(userId, notificationId);
  }

  @Post(':id/ack')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Acknowledge push delivery (client confirms receipt)' })
  @ApiParam({ name: 'id', description: 'Notification ID from push payload' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, type: ErrorResponseDto, description: 'NOTIF_010 — not found' })
  acknowledge(
    @CurrentUser('sub') userId: string,
    @Param('id') notificationId: string,
  ): Promise<void> {
    return this.notificationsService.acknowledge(userId, notificationId);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, schema: { example: { updated: 5 } } })
  markAllRead(
    @CurrentUser('sub') userId: string,
  ): Promise<{ updated: number }> {
    return this.notificationsService.markAllRead(userId);
  }
}
