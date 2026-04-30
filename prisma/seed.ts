import { PrismaClient, NotificationCategory } from '@prisma/client';

const prisma = new PrismaClient();

const templates = [
  {
    key: 'new_follower',
    title: '{{actorName}} followed you',
    body: 'Tap to view their profile',
    deepLinkPath: 'scroller://profile/{{actorId}}',
    category: NotificationCategory.social,
  },
  {
    key: 'new_like',
    title: '{{actorName}} liked your video',
    body: '"{{videoTitle}}"',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: NotificationCategory.social,
  },
  {
    key: 'new_comment',
    title: '{{actorName}} commented on your video',
    body: '"{{commentText}}"',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: NotificationCategory.social,
  },
  {
    key: 'new_message',
    title: 'New message from {{actorName}}',
    body: '{{messagePreview}}',
    deepLinkPath: 'scroller://chat/{{channelId}}',
    category: NotificationCategory.message,
  },
  {
    key: 'mention',
    title: '{{actorName}} mentioned you',
    body: '"{{commentText}}"',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: NotificationCategory.social,
  },
  {
    key: 'video_processed',
    title: 'Your video is ready',
    body: '"{{videoTitle}}" has finished processing and is now live',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: NotificationCategory.content,
  },
  {
    key: 'video_failed',
    title: 'Video processing failed',
    body: '"{{videoTitle}}" could not be processed. Please try uploading again.',
    deepLinkPath: 'scroller://studio/{{videoId}}',
    category: NotificationCategory.content,
  },
];

async function main(): Promise<void> {
  console.log('Seeding notification templates...');

  for (const t of templates) {
    await prisma.notificationTemplate.upsert({
      where: { key: t.key },
      create: t,
      update: { title: t.title, body: t.body, deepLinkPath: t.deepLinkPath },
    });
    console.log(`  ✓ ${t.key}`);
  }

  console.log('Done.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
