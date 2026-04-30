import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { NotificationsService } from '../notifications/notifications.service';
import { SCROLLER_DLX, SCROLLER_EXCHANGE, Queues, RoutingKeys } from './events.constants';

interface FriendshipCreatedPayload {
  followerId: string;
  followedId: string;
  followerName: string;
  followerAvatarUrl?: string;
}

@Injectable()
export class FriendshipCreatedConsumer {
  private readonly logger = new Logger(FriendshipCreatedConsumer.name);

  constructor(private readonly notifications: NotificationsService) {}

  @RabbitSubscribe({
    exchange: SCROLLER_EXCHANGE,
    routingKey: RoutingKeys.FRIENDSHIP_CREATED,
    queue: Queues.NOTIFICATIONS_FRIENDSHIP_CREATED,
    queueOptions: { durable: true, deadLetterExchange: SCROLLER_DLX },
  })
  async handle(payload: FriendshipCreatedPayload): Promise<void> {
    this.logger.log(`friendship.created follower=${payload.followerId} → followed=${payload.followedId}`);

    try {
      await this.notifications.dispatch({
        userId:      payload.followedId,
        templateKey: 'new_follower',
        actorId:     payload.followerId,
        data: {
          actorName:      payload.followerName,
          actorAvatarUrl: payload.followerAvatarUrl ?? '',
        },
      });
    } catch (err) {
      this.logger.error(`Failed to notify new_follower followerId=${payload.followerId}: ${String(err)}`);
      throw err;
    }
  }
}
