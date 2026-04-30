import { Injectable } from '@nestjs/common';
import { NotificationCategory, NotificationPreference } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { PreferencesResponseDto } from './dto/preferences-response.dto';

/**
 * Maps a NotificationCategory to the push/in-app preference fields.
 * Keyed by category, value is the preference field name on the model.
 */
const PUSH_FIELD_MAP: Record<string, keyof NotificationPreference> = {
  new_follower:    'pushNewFollower',
  new_like:        'pushNewLike',
  new_comment:     'pushNewComment',
  new_message:     'pushNewMessage',
  mention:         'pushMentions',
  video_processed: 'pushVideoProcessed',
  video_failed:    'pushVideoProcessed',
};

const IN_APP_FIELD_MAP: Record<string, keyof NotificationPreference> = {
  new_follower: 'inAppNewFollower',
  new_like:     'inAppNewLike',
  new_comment:  'inAppNewComment',
  mention:      'inAppMentions',
};

@Injectable()
export class PreferencesService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreate(userId: string): Promise<NotificationPreference> {
    return this.prisma.notificationPreference.upsert({
      where:  { userId },
      create: { userId },
      update: {},
    });
  }

  async update(userId: string, dto: UpdatePreferencesDto): Promise<PreferencesResponseDto> {
    const prefs = await this.prisma.notificationPreference.upsert({
      where:  { userId },
      create: { userId, ...dto },
      update: dto,
    });
    return this.toDto(prefs);
  }

  async get(userId: string): Promise<PreferencesResponseDto> {
    const prefs = await this.getOrCreate(userId);
    return this.toDto(prefs);
  }

  /**
   * Returns true if a push notification for the given template key should be
   * delivered to this user right now (respects global toggle, per-category
   * toggle, and quiet hours).
   */
  async shouldDeliverPush(userId: string, templateKey: string): Promise<boolean> {
    const prefs = await this.getOrCreate(userId);

    if (!prefs.pushEnabled) return false;

    const field = PUSH_FIELD_MAP[templateKey];
    if (field && prefs[field] === false) return false;

    // Respect quiet hours
    if (prefs.quietHoursEnabled && this.isQuietHour(prefs)) return false;

    return true;
  }

  /**
   * Returns true if an in-app notification for the given template key should
   * be created in the user's inbox.
   */
  shouldDeliverInApp(prefs: NotificationPreference, templateKey: string): boolean {
    if (!prefs.inAppEnabled) return false;
    const field = IN_APP_FIELD_MAP[templateKey];
    if (field && prefs[field] === false) return false;
    return true;
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  private isQuietHour(prefs: NotificationPreference): boolean {
    if (prefs.quietHoursStart == null || prefs.quietHoursEnd == null) return false;

    const now = new Date();
    const hour = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: prefs.timezone,
    }).format(now);
    const h = parseInt(hour, 10);

    const start = prefs.quietHoursStart;
    const end   = prefs.quietHoursEnd;

    // Range can wrap midnight: e.g. start=22, end=7
    return start <= end ? h >= start && h < end : h >= start || h < end;
  }

  private toDto(p: NotificationPreference): PreferencesResponseDto {
    return {
      id:                 p.id,
      userId:             p.userId,
      pushEnabled:        p.pushEnabled,
      inAppEnabled:       p.inAppEnabled,
      pushNewFollower:    p.pushNewFollower,
      pushNewLike:        p.pushNewLike,
      pushNewComment:     p.pushNewComment,
      pushNewMessage:     p.pushNewMessage,
      pushMentions:       p.pushMentions,
      pushVideoProcessed: p.pushVideoProcessed,
      pushSystem:         p.pushSystem,
      inAppNewFollower:   p.inAppNewFollower,
      inAppNewLike:       p.inAppNewLike,
      inAppNewComment:    p.inAppNewComment,
      inAppMentions:      p.inAppMentions,
      inAppSystem:        p.inAppSystem,
      quietHoursEnabled:  p.quietHoursEnabled,
      quietHoursStart:    p.quietHoursStart,
      quietHoursEnd:      p.quietHoursEnd,
      timezone:           p.timezone,
      updatedAt:          p.updatedAt,
    };
  }
}
