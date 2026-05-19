const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const templates = [
  {
    key: 'new_follower',
    title: '{{actorName}} started following you',
    body: 'Say hello back 👋',
    deepLinkPath: 'scroller://profile/{{actorId}}',
    category: 'social',
  },
  {
    key: 'new_like',
    title: '{{actorName}} liked your video',
    body: '{{#if videoTitle}}"{{videoTitle}}" just got a new like{{else}}Someone liked your video{{/if}}',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: 'content',
  },
  {
    key: 'new_comment',
    title: '{{actorName}} commented on your video',
    body: '{{#if commentText}}"{{commentText}}"{{else}}Check out the new comment{{/if}}',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: 'content',
  },
  {
    key: 'mention',
    title: '{{actorName}} mentioned you',
    body: '{{#if commentText}}"{{commentText}}"{{else}}You were mentioned in a comment{{/if}}',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: 'social',
  },
  {
    key: 'video_processed',
    title: 'Your video is ready 🎉',
    body: '{{#if videoTitle}}"{{videoTitle}}" is now live{{else}}Your video is now live{{/if}}',
    deepLinkPath: 'scroller://video/{{videoId}}',
    category: 'content',
  },
];

async function main() {
  console.log('Seeding notification templates...');
  for (const template of templates) {
    await prisma.notificationTemplate.upsert({
      where: { key: template.key },
      update: template,
      create: template,
    });
  }
  console.log(`Seeded ${templates.length} templates.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
