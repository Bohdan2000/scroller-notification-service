import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { NotificationsService } from '../notifications/notifications.service';
import { SCROLLER_DLX, SCROLLER_EXCHANGE, Queues, RoutingKeys } from './events.constants';

interface UserMentionedPayload {
  mentionedUserId: string;
  actorId: string;
  actorName: string;
  contextType: 'comment' | 'video';
  contextId: string;
  contextTitle?: string;
}

@Injectable()
export class UserMentionedConsumer {
  private readonly logger = new Logger(UserMentionedConsumer.name);

  constructor(private readonly notifications: NotificationsService) {}

  @RabbitSubscribe({
    exchange: SCROLLER_EXCHANGE,
    routingKey: RoutingKeys.USER_MENTIONED,
    queue: Queues.NOTIFICATIONS_USER_MENTIONED,
    queueOptions: { durable: true, deadLetterExchange: SCROLLER_DLX },
  })
  async handle(payload: UserMentionedPayload): Promise<void> {
    this.logger.log(`user.mentioned mentionedUser=${payload.mentionedUserId} by actor=${payload.actorId}`);

    if (payload.actorId === payload.mentionedUserId) return;

    try {
      await this.notifications.dispatch({
        userId:      payload.mentionedUserId,
        templateKey: 'mention',
        actorId:     payload.actorId,
        data: {
          actorName:    payload.actorName,
          contextType:  payload.contextType,
          contextId:    payload.contextId,
          contextTitle: payload.contextTitle ?? '',
        },
      });
    } catch (err) {
      this.logger.error(`Failed to notify mention mentionedUser=${payload.mentionedUserId}: ${String(err)}`);
      throw err;
    }
  }
}
