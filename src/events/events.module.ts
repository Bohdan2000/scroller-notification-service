import { Module } from '@nestjs/common';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NotificationsModule } from '../notifications/notifications.module';
import { SCROLLER_DLX, SCROLLER_EXCHANGE } from './events.constants';
import { VideoReadyConsumer } from './video-ready.consumer';
import { FriendshipCreatedConsumer } from './friendship-created.consumer';
import { VideoLikedConsumer } from './video-liked.consumer';
import { VideoCommentedConsumer } from './video-commented.consumer';
import { UserMentionedConsumer } from './user-mentioned.consumer';

@Module({
  imports: [
    RabbitMQModule.forRootAsync(RabbitMQModule, {
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        exchanges: [
          { name: SCROLLER_EXCHANGE, type: 'topic' },
          { name: SCROLLER_DLX, type: 'direct' },
        ],
        uri: config.get<string>('rabbitmq.url', 'amqp://guest:guest@localhost:5672'),
        connectionInitOptions: { wait: false },
      }),
      inject: [ConfigService],
    }),
    NotificationsModule,
  ],
  providers: [
    VideoReadyConsumer,
    FriendshipCreatedConsumer,
    VideoLikedConsumer,
    VideoCommentedConsumer,
    UserMentionedConsumer,
  ],
})
export class EventsModule {}
