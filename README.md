# Notifications Service

Handles push notifications (FCM), in-app notification inbox, device token management, notification preferences, and delivery tracking for the Scroller platform.

## Responsibilities

| Domain | Description |
|---|---|
| **Devices** | Register / deregister FCM push tokens per user-device |
| **Notifications** | Create & deliver push + in-app notifications from templates |
| **Preferences** | Per-user opt-in/out per category, quiet hours |
| **Templates** | Handlebars-based title/body/deeplink templates keyed by event type |
| **Delivery** | Per-delivery status log: `pending → sent → delivered / failed / skipped` |

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/notifications/devices` | JWT | Register device token |
| `DELETE` | `/notifications/devices/:id` | JWT | Remove device token |
| `GET` | `/notifications` | JWT | Paginated in-app inbox |
| `POST` | `/notifications/:id/read` | JWT | Mark notification read |
| `POST` | `/notifications/read-all` | JWT | Mark all notifications read |
| `PUT` | `/notifications/preferences` | JWT | Update notification preferences |
| `GET` | `/notifications/preferences` | JWT | Get notification preferences |
| `POST` | `/internal/notifications/send` | API Key | Send notification (service-to-service) |
| `GET` | `/health` | — | Liveness probe |

## Environment

Copy `.env.example` to `.env` and fill in values:

```bash
cp .env.example .env
```

## Running locally

```bash
# Start dependencies (Postgres)
docker-compose up -d postgres

# Install dependencies
npm install

# Run migrations
npm run prisma:migrate:dev

# Seed templates
npm run prisma:seed

# Start in watch mode
npm run start:dev
```

## Running with Docker Compose (full stack)

```bash
docker-compose up --build
```

## Notification flow

```
Triggering service
  → POST /internal/notifications/send  { userId, templateKey, data }
      ↓
  NotificationsService.dispatch()
      ├── TemplatesService.render(templateKey, data)     → resolved title/body/deepLink
      ├── PreferencesService.check(userId, category)    → should deliver?
      ├── prisma.inAppNotification.create()              → inbox record
      ├── DeliveryService.log(channel: in_app, ...)      → pending
      └── if push allowed:
            DevicesService.getActiveTokens(userId)
            → for each token:
                FirebaseService.send(token, payload)
                DeliveryService.update(status: sent | failed)
                if token invalid → DevicesService.deactivate(token)
```

## Template keys (seed defaults)

| Key | Category | Description |
|---|---|---|
| `new_follower` | social | Someone followed you |
| `new_like` | social | Someone liked your video |
| `new_comment` | social | Someone commented on your video |
| `new_message` | message | New direct message |
| `video_processed` | content | Your video finished processing |
| `video_failed` | content | Your video processing failed |
| `mention` | social | Someone mentioned you |

## Architecture notes

- This service owns its own PostgreSQL database schema.
- No direct DB access from other services — communicate via the `/internal` HTTP endpoint.
- Events (`notification.sent`, `notification.failed`) are emitted as log entries today; wire to a message broker (RabbitMQ / Kafka) when ready without changing service internals.
- FCM token cleanup is automatic: any `messaging/registration-token-not-registered` response deactivates the token in-DB.
