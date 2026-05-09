import { Injectable, Logger } from '@nestjs/common';
import { InAppNotification } from '@prisma/client';
import { FirebaseService } from '../firebase/firebase.service';
import { TemplatesService } from '../templates/templates.service';
import { DeliveryService } from '../delivery/delivery.service';
import { DevicesService } from '../devices/devices.service';
import { PreferencesService } from '../preferences/preferences.service';
import { PrismaService } from '../prisma/prisma.service';
import { SendNotificationDto } from './dto/send-notification.dto';
import { ListNotificationsDto } from './dto/list-notifications.dto';
import { NotificationListResponseDto, NotificationResponseDto } from './dto/notification-response.dto';
import { NotificationNotFoundException, NotificationOwnershipException } from '../common/exceptions/domain.exceptions';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma:       PrismaService,
    private readonly firebase:     FirebaseService,
    private readonly templates:    TemplatesService,
    private readonly delivery:     DeliveryService,
    private readonly devices:      DevicesService,
    private readonly preferences:  PreferencesService,
  ) {}

  // ─── Dispatch ────────────────────────────────────────────────────────────────

  async dispatch(dto: SendNotificationDto): Promise<void> {
    const { userId, templateKey, actorId, data } = dto;

    const rendered = await this.templates.render(templateKey, data);

    // Always create the in-app record — it anchors delivery tracking
    const notification = await this.delivery.createNotification({
      userId,
      actorId,
      templateId: rendered.templateId,
      category:   rendered.category,
      title:      rendered.title,
      body:       rendered.body,
      imageUrl:   rendered.imageUrl,
      deepLink:   rendered.deepLink,
      data,
    });

    await this.delivery.logInApp(notification.id);

    // Push delivery
    const shouldPush = await this.preferences.shouldDeliverPush(userId, templateKey);
    if (!shouldPush) {
      this.logger.debug(`Push skipped for userId=${userId} template=${templateKey} (preferences)`);
      return;
    }

    const tokens = await this.devices.getActiveTokens(userId);
    if (tokens.length === 0) {
      this.logger.debug(`No active tokens for userId=${userId}`);
      return;
    }

    const payload = {
      title:    rendered.title,
      body:     rendered.body,
      imageUrl: rendered.imageUrl ?? undefined,
      data: {
        notificationId: notification.id,
        deepLink:       rendered.deepLink ?? '',
      },
    };

    this.logger.log(`FCM → userId=${userId} tokens=${tokens.length} payload=${JSON.stringify(payload)}`);

    const deliveryIds = await Promise.all(
      tokens.map((t) => this.delivery.logPushPending(notification.id, t.id)),
    );

    const results = await this.firebase.sendToMultiple(
      tokens.map((t) => t.token),
      payload,
    );

    await Promise.all(
      results.map(async (result, i) => {
        const token = tokens[i];
        if (result.success && result.messageId) {
          this.logger.log(`FCM ✓ token[${i}] messageId=${result.messageId}`);
          await this.delivery.markSent(deliveryIds[i], result.messageId);
        } else {
          this.logger.warn(`FCM ✗ token[${i}] error=${result.errorCode}: ${result.errorMessage}`);
          await this.delivery.markFailed(deliveryIds[i], result.errorCode ?? 'unknown', result.errorMessage ?? 'FCM send failed');
          if (result.tokenInvalid) {
            this.logger.warn(`Deactivating invalid token id=${token.id}`);
            await this.devices.deactivate(token.id);
          }
        }
      }),
    );
  }

  // ─── Inbox ───────────────────────────────────────────────────────────────────

  async list(userId: string, query: ListNotificationsDto): Promise<NotificationListResponseDto> {
    const page  = query.page  ?? 1;
    const limit = query.limit ?? 20;
    const skip  = (page - 1) * limit;

    const where = { userId, ...(query.unreadOnly && { isRead: false }) };

    const [notifications, total, unreadCount] = await Promise.all([
      this.prisma.inAppNotification.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
      this.prisma.inAppNotification.count({ where }),
      this.prisma.inAppNotification.count({ where: { userId, isRead: false } }),
    ]);

    return { data: notifications.map(this.toDto), total, page, limit, unreadCount };
  }

  async markRead(userId: string, notificationId: string): Promise<NotificationResponseDto> {
    const notification = await this.prisma.inAppNotification.findUnique({ where: { id: notificationId } });

    if (!notification)                    throw new NotificationNotFoundException();
    if (notification.userId !== userId)   throw new NotificationOwnershipException();
    if (notification.isRead)              return this.toDto(notification);

    const updated = await this.prisma.inAppNotification.update({
      where: { id: notificationId },
      data:  { isRead: true, readAt: new Date() },
    });

    return this.toDto(updated);
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    const result = await this.prisma.inAppNotification.updateMany({
      where: { userId, isRead: false },
      data:  { isRead: true, readAt: new Date() },
    });
    return { updated: result.count };
  }

  async acknowledge(userId: string, notificationId: string): Promise<void> {
    const notification = await this.prisma.inAppNotification.findUnique({
      where: { id: notificationId },
      select: { userId: true },
    });

    if (!notification)                  throw new NotificationNotFoundException();
    if (notification.userId !== userId) throw new NotificationOwnershipException();

    await this.delivery.markDelivered(notificationId);
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  private toDto(n: InAppNotification): NotificationResponseDto {
    return {
      id:        n.id,
      title:     n.title,
      body:      n.body,
      imageUrl:  n.imageUrl,
      deepLink:  n.deepLink,
      actorId:   n.actorId,
      data:      n.data as Record<string, unknown>,
      category:  n.category,
      isRead:    n.isRead,
      readAt:    n.readAt,
      createdAt: n.createdAt,
    };
  }
}
