import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { NotificationsService } from '../notifications/notifications.service';
import { SCROLLER_DLX, SCROLLER_EXCHANGE, Queues, RoutingKeys } from './events.constants';

interface VideoLikedPayload {
  videoId: string;
  videoOwnerId: string;
  actorId: string;
  videoTitle?: string;
  actorName?: string;
}

@Injectable()
export class VideoLikedConsumer {
  private readonly logger = new Logger(VideoLikedConsumer.name);

  constructor(private readonly notifications: NotificationsService) {}

  @RabbitSubscribe({
    exchange: SCROLLER_EXCHANGE,
    routingKey: RoutingKeys.VIDEO_LIKED,
    queue: Queues.NOTIFICATIONS_VIDEO_LIKED,
    queueOptions: { durable: true, deadLetterExchange: SCROLLER_DLX },
  })
  async handle(payload: VideoLikedPayload): Promise<void> {
    this.logger.log(`video.liked videoId=${payload.videoId} by actorId=${payload.actorId}`);

    // Don't notify when a user likes their own video
    if (payload.actorId === payload.videoOwnerId) return;

    try {
      await this.notifications.dispatch({
        userId:      payload.videoOwnerId,
        templateKey: 'new_like',
        actorId:     payload.actorId,
        data: {
          actorName:  payload.actorName  ?? '',
          videoTitle: payload.videoTitle ?? '',
          videoId:    payload.videoId,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to notify new_like videoId=${payload.videoId}: ${String(err)}`);
      throw err;
    }
  }
}
