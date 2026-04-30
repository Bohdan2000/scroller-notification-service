import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { NotificationsService } from '../notifications/notifications.service';
import { SCROLLER_DLX, SCROLLER_EXCHANGE, Queues, RoutingKeys } from './events.constants';

interface VideoAssetReadyPayload {
  videoId: string;
  ownerId: string;
  title: string;
  thumbnailUrl?: string;
}

@Injectable()
export class VideoReadyConsumer {
  private readonly logger = new Logger(VideoReadyConsumer.name);

  constructor(private readonly notifications: NotificationsService) {}

  @RabbitSubscribe({
    exchange: SCROLLER_EXCHANGE,
    routingKey: RoutingKeys.VIDEO_ASSET_READY,
    queue: Queues.NOTIFICATIONS_VIDEO_READY,
    queueOptions: { durable: true, deadLetterExchange: SCROLLER_DLX },
  })
  async handle(payload: VideoAssetReadyPayload): Promise<void> {
    this.logger.log(`video.asset.ready videoId=${payload.videoId} owner=${payload.ownerId}`);

    try {
      await this.notifications.dispatch({
        userId:      payload.ownerId,
        templateKey: 'video_processed',
        data: {
          videoId:    payload.videoId,
          videoTitle: payload.title,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to notify video_processed videoId=${payload.videoId}: ${String(err)}`);
      throw err;
    }
  }
}
