import { Injectable, Logger } from '@nestjs/common';
import { DeliveryChannel, DeliveryStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DeliveryService {
  private readonly logger = new Logger(DeliveryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async logInApp(notificationId: string): Promise<string> {
    const delivery = await this.prisma.notificationDelivery.create({
      data: {
        inAppNotificationId: notificationId,
        channel: DeliveryChannel.in_app,
        status:  DeliveryStatus.sent,
        sentAt:  new Date(),
      },
    });
    return delivery.id;
  }

  async logPushPending(
    notificationId: string,
    deviceTokenId: string,
  ): Promise<string> {
    const delivery = await this.prisma.notificationDelivery.create({
      data: {
        inAppNotificationId: notificationId,
        deviceTokenId,
        channel: DeliveryChannel.push,
        status:  DeliveryStatus.pending,
      },
    });
    return delivery.id;
  }

  async markSent(deliveryId: string, fcmMessageId: string): Promise<void> {
    await this.prisma.notificationDelivery.update({
      where: { id: deliveryId },
      data: {
        status:      DeliveryStatus.sent,
        fcmMessageId,
        sentAt:      new Date(),
      },
    });
  }

  async markFailed(
    deliveryId: string,
    errorCode: string,
    errorMessage: string,
  ): Promise<void> {
    await this.prisma.notificationDelivery.update({
      where: { id: deliveryId },
      data: {
        status:       DeliveryStatus.failed,
        errorCode,
        errorMessage,
        failedAt:     new Date(),
      },
    });
    this.logger.warn(`Delivery ${deliveryId} failed [${errorCode}]: ${errorMessage}`);
  }

  async markSkipped(deliveryId: string, reason: string): Promise<void> {
    await this.prisma.notificationDelivery.update({
      where: { id: deliveryId },
      data: {
        status:       DeliveryStatus.skipped,
        errorMessage: reason,
      },
    });
  }

  async markDelivered(notificationId: string): Promise<void> {
    await this.prisma.notificationDelivery.updateMany({
      where: {
        inAppNotificationId: notificationId,
        channel: DeliveryChannel.push,
        status:  DeliveryStatus.sent,
      },
      data: {
        status:      DeliveryStatus.delivered,
        deliveredAt: new Date(),
      },
    });
  }
}
