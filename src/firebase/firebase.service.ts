import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

export interface FcmPayload {
  title: string;
  body: string;
  imageUrl?: string;
  data?: Record<string, string>;
}

export interface FcmResult {
  success: boolean;
  messageId?: string;
  errorCode?: string;
  errorMessage?: string;
  /** True when FCM says the token is permanently invalid and should be removed */
  tokenInvalid?: boolean;
}

const UNREGISTERED_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: admin.app.App;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const keyPath = this.config.get<string>('firebase.keyPath', '');

    const credential = keyPath
      ? admin.credential.cert(keyPath)
      : admin.credential.cert({
          projectId:   this.config.get<string>('firebase.projectId'),
          clientEmail: this.config.get<string>('firebase.clientEmail'),
          privateKey:  this.config.get<string>('firebase.privateKey'),
        });

    this.app = admin.initializeApp({ credential });
    this.logger.log('Firebase Admin SDK initialised');
  }

  async sendToDevice(token: string, payload: FcmPayload): Promise<FcmResult> {
    try {
      const message: admin.messaging.Message = {
        token,
        notification: {
          title: payload.title,
          body:  payload.body,
          ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
        },
        data: payload.data ?? {},
        apns: {
          payload: { aps: { sound: 'default', badge: 1 } },
        },
        android: {
          priority: 'high',
          notification: { sound: 'default', channelId: 'default' },
        },
      };

      const messageId = await this.app.messaging().send(message);
      return { success: true, messageId };
    } catch (err: unknown) {
      const fcmErr = err as admin.FirebaseError;
      const errorCode    = fcmErr.code ?? 'unknown';
      const errorMessage = fcmErr.message ?? 'FCM send failed';
      const tokenInvalid = UNREGISTERED_CODES.has(errorCode);

      this.logger.warn(`FCM send failed [${errorCode}]: ${errorMessage}`);
      return { success: false, errorCode, errorMessage, tokenInvalid };
    }
  }

  /**
   * Sends to multiple tokens in a single FCM batch request (max 500 per call).
   * Returns per-token results in the same order as the input array.
   */
  async sendToMultiple(
    tokens: string[],
    payload: FcmPayload,
  ): Promise<FcmResult[]> {
    if (tokens.length === 0) return [];

    const messages: admin.messaging.Message[] = tokens.map((token) => ({
      token,
      notification: {
        title: payload.title,
        body:  payload.body,
        ...(payload.imageUrl && { imageUrl: payload.imageUrl }),
      },
      data: payload.data ?? {},
      apns: {
        payload: { aps: { sound: 'default', badge: 1 } },
      },
      android: { priority: 'high' as const, notification: { sound: 'default' } },
    }));

    const batchResponse = await this.app.messaging().sendEach(messages);

    return batchResponse.responses.map((r) => {
      if (r.success) {
        return { success: true, messageId: r.messageId };
      }
      const errorCode    = r.error?.code ?? 'unknown';
      const errorMessage = r.error?.message ?? 'FCM send failed';
      return {
        success: false,
        errorCode,
        errorMessage,
        tokenInvalid: UNREGISTERED_CODES.has(errorCode),
      };
    });
  }
}
