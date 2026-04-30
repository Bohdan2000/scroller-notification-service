export const SCROLLER_EXCHANGE = 'scroller.topic';
export const SCROLLER_DLX = 'scroller.dlx';

export const Queues = {
  NOTIFICATIONS_VIDEO_READY:      'notifications.video.asset.ready',
  NOTIFICATIONS_FRIENDSHIP_CREATED: 'notifications.friendship.created',
  NOTIFICATIONS_VIDEO_LIKED:      'notifications.video.liked',
  NOTIFICATIONS_VIDEO_COMMENTED:  'notifications.video.commented',
  NOTIFICATIONS_USER_MENTIONED:   'notifications.user.mentioned',
} as const;

export const RoutingKeys = {
  VIDEO_ASSET_READY:    'video.asset.ready',
  FRIENDSHIP_CREATED:   'friendship.created',
  VIDEO_LIKED:          'video.liked',
  VIDEO_COMMENTED:      'video.commented',
  USER_MENTIONED:       'user.mentioned',
} as const;
