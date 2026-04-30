import { Injectable, Logger } from '@nestjs/common';
import { InAppNotification } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FirebaseService } from '../firebase/firebase.service';
import { TemplatesService } from '../templates/templates.service';
import { DeliveryService } from '../delivery/delivery.service';
import { DevicesService } from '../devices/devices.service';
import { PreferencesService } from '../preferences/preferences.service';
import { SendNotificationDto } from './dto/send-notification.dto';
import { ListNotificationsDto } from './dto/list-notifications.dto';
import {
  NotificationListResponseDto,
  NotificationResponseDto,
} from './dto/notification-response.dto';
import {
  NotificationNotFoundException,
  NotificationOwnershipException,
} from '../common/exceptions/domain.exceptions';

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

  /**
   * Main entry point called by other services (via /internal endpoint).
   * Renders the template, checks preferences, creates the inbox record,
   * and dispatches FCM push to all active device tokens.
   *
   * Designed to be event-ready: emit `notification.dispatched` event here
   * when a message broker is wired up.
   */
  async dispatch(dto: SendNotificationDto): Promise<void> {
    const { userId, templateKey, actorId, data } = dto;

    // 1. Render template (throws TemplateNotFoundException if key is invalid)
    const rendered = await this.templates.render(templateKey, data);

    // 2. Load preferences once — used for both in-app and push decisions
    const prefs = await this.preferences.getOrCreate(userId);

    // 3. Create in-app notification if preferences allow
    let notification: InAppNotification | null = null;

    if (this.preferences.shouldDeliverInApp(prefs, templateKey)) {
      const template = await this.prisma.notificationTemplate.findUnique({
        where: { key: templateKey },
      });

      notification = await this.prisma.inAppNotification.create({
        data: {
          userId,
          actorId:    actorId ?? null,
          templateId: rendered.templateId,
          title:      rendered.title,
          body:       rendered.body,
          imageUrl:   rendered.imageUrl,
          deepLink:   rendered.deepLink,
          data:       data as object,
          category:   template!.category,
        },
      });

      await this.delivery.logInApp(notification.id);
    }

    // 4. Push delivery
    if (!notification) return; // nothing to push if in-app was skipped

    const shouldPush = await this.preferences.shouldDeliverPush(userId, templateKey);

    if (!shouldPush) {
      this.logger.debug(`Push skipped for user=${userId} template=${templateKey} (preferences)`);
      return;
    }

    const tokens = await this.devices.getActiveTokens(userId);
    if (tokens.length === 0) return;

    const payload = {
      title:    rendered.title,
      body:     rendered.body,
      imageUrl: rendered.imageUrl ?? undefined,
      // Pass key routing data as FCM data payload for client-side deep-link handling
      data: {
        notificationId: notification.id,
        deepLink:       rendered.deepLink ?? '',
        category:       notification.category,
      },
    };

    // Log pending delivery for each token
    const deliveryIds = await Promise.all(
      tokens.map((t) => this.delivery.logPushPending(notification!.id, t.id)),
    );

    // Batch send via FCM
    const results = await this.firebase.sendToMultiple(
      tokens.map((t) => t.token),
      payload,
    );

    // Process results — update delivery records, deactivate invalid tokens
    await Promise.all(
      results.map(async (result, i) => {
        const deliveryId = deliveryIds[i];
        const token      = tokens[i];

        if (result.success && result.messageId) {
          await this.delivery.markSent(deliveryId, result.messageId);
        } else {
          await this.delivery.markFailed(
            deliveryId,
            result.errorCode ?? 'unknown',
            result.errorMessage ?? 'FCM send failed',
          );

          if (result.tokenInvalid) {
            this.logger.warn(`Deactivating invalid token id=${token.id}`);
            await this.devices.deactivate(token.id);
          }
        }
      }),
    );
  }

  // ─── Inbox ───────────────────────────────────────────────────────────────────

  async list(
    userId: string,
    query: ListNotificationsDto,
  ): Promise<NotificationListResponseDto> {
    const page  = query.page  ?? 1;
    const limit = query.limit ?? 20;
    const skip  = (page - 1) * limit;

    const where = {
      userId,
      ...(query.unreadOnly && { isRead: false }),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      this.prisma.inAppNotification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.inAppNotification.count({ where }),
      this.prisma.inAppNotification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      data:        notifications.map(this.toDto),
      total,
      page,
      limit,
      unreadCount,
    };
  }

  async markRead(userId: string, notificationId: string): Promise<NotificationResponseDto> {
    const notification = await this.prisma.inAppNotification.findUnique({
      where: { id: notificationId },
    });

    if (!notification)            throw new NotificationNotFoundException();
    if (notification.userId !== userId) throw new NotificationOwnershipException();
    if (notification.isRead)      return this.toDto(notification);

    const updated = await this.prisma.inAppNotification.update({
      where: { id: notificationId },
      data:  { isRead: true, readAt: new Date() },
    });

    return this.toDto(updated);
  }

  async acknowledge(userId: string, notificationId: string): Promise<void> {
    const notification = await this.prisma.inAppNotification.findUnique({
      where: { id: notificationId },
      select: { userId: true },
    });

    if (!notification)                   throw new NotificationNotFoundException();
    if (notification.userId !== userId)  throw new NotificationOwnershipException();

    await this.delivery.markDelivered(notificationId);
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    const result = await this.prisma.inAppNotification.updateMany({
      where: { userId, isRead: false },
      data:  { isRead: true, readAt: new Date() },
    });
    return { updated: result.count };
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
