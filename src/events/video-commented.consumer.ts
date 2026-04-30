import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { NotificationsService } from '../notifications/notifications.service';
import { SCROLLER_DLX, SCROLLER_EXCHANGE, Queues, RoutingKeys } from './events.constants';

interface VideoCommentedPayload {
  videoId: string;
  videoTitle: string;
  videoOwnerId: string;
  actorId: string;
  actorName: string;
  commentPreview: string;
}

@Injectable()
export class VideoCommentedConsumer {
  private readonly logger = new Logger(VideoCommentedConsumer.name);

  constructor(private readonly notifications: NotificationsService) {}

  @RabbitSubscribe({
    exchange: SCROLLER_EXCHANGE,
    routingKey: RoutingKeys.VIDEO_COMMENTED,
    queue: Queues.NOTIFICATIONS_VIDEO_COMMENTED,
    queueOptions: { durable: true, deadLetterExchange: SCROLLER_DLX },
  })
  async handle(payload: VideoCommentedPayload): Promise<void> {
    this.logger.log(`video.commented videoId=${payload.videoId} by actorId=${payload.actorId}`);

    if (payload.actorId === payload.videoOwnerId) return;

    try {
      await this.notifications.dispatch({
        userId:      payload.videoOwnerId,
        templateKey: 'new_comment',
        actorId:     payload.actorId,
        data: {
          actorName:      payload.actorName,
          videoTitle:     payload.videoTitle,
          videoId:        payload.videoId,
          commentPreview: payload.commentPreview,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to notify new_comment videoId=${payload.videoId}: ${String(err)}`);
      throw err;
    }
  }
}
