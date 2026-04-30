import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { TemplatesModule } from '../templates/templates.module';
import { DeliveryModule } from '../delivery/delivery.module';
import { DevicesModule } from '../devices/devices.module';
import { PreferencesModule } from '../preferences/preferences.module';

@Module({
  imports: [FirebaseModule, TemplatesModule, DeliveryModule, DevicesModule, PreferencesModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
