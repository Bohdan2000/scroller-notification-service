-- Enums

CREATE TYPE "Platform" AS ENUM ('ios', 'android', 'web');
CREATE TYPE "NotificationCategory" AS ENUM ('social', 'content', 'message', 'system');
CREATE TYPE "DeliveryChannel" AS ENUM ('push', 'in_app');
CREATE TYPE "DeliveryStatus" AS ENUM ('pending', 'sent', 'delivered', 'failed', 'skipped');

-- device_tokens

CREATE TABLE "device_tokens" (
  "id"          UUID        NOT NULL DEFAULT gen_random_uuid(),
  "user_id"     TEXT        NOT NULL,
  "token"       TEXT        NOT NULL,
  "platform"    "Platform"  NOT NULL,
  "device_id"   TEXT,
  "app_version" TEXT,
  "is_active"   BOOLEAN     NOT NULL DEFAULT true,
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "device_tokens_user_token_unique" UNIQUE ("user_id", "token")
);

CREATE INDEX "device_tokens_user_id_is_active_idx" ON "device_tokens"("user_id", "is_active");

-- notification_preferences

CREATE TABLE "notification_preferences" (
  "id"                    UUID        NOT NULL DEFAULT gen_random_uuid(),
  "user_id"               TEXT        NOT NULL,
  "push_enabled"          BOOLEAN     NOT NULL DEFAULT true,
  "in_app_enabled"        BOOLEAN     NOT NULL DEFAULT true,
  "push_new_follower"     BOOLEAN     NOT NULL DEFAULT true,
  "push_new_like"         BOOLEAN     NOT NULL DEFAULT true,
  "push_new_comment"      BOOLEAN     NOT NULL DEFAULT true,
  "push_new_message"      BOOLEAN     NOT NULL DEFAULT true,
  "push_mentions"         BOOLEAN     NOT NULL DEFAULT true,
  "push_video_processed"  BOOLEAN     NOT NULL DEFAULT true,
  "push_system"           BOOLEAN     NOT NULL DEFAULT true,
  "in_app_new_follower"   BOOLEAN     NOT NULL DEFAULT true,
  "in_app_new_like"       BOOLEAN     NOT NULL DEFAULT true,
  "in_app_new_comment"    BOOLEAN     NOT NULL DEFAULT true,
  "in_app_mentions"       BOOLEAN     NOT NULL DEFAULT true,
  "in_app_system"         BOOLEAN     NOT NULL DEFAULT true,
  "quiet_hours_enabled"   BOOLEAN     NOT NULL DEFAULT false,
  "quiet_hours_start"     INT,
  "quiet_hours_end"       INT,
  "timezone"              TEXT        NOT NULL DEFAULT 'UTC',
  "created_at"            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"            TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_preferences_user_id_unique" UNIQUE ("user_id")
);

-- notification_templates

CREATE TABLE "notification_templates" (
  "id"             UUID                    NOT NULL DEFAULT gen_random_uuid(),
  "key"            TEXT                    NOT NULL,
  "title"          TEXT                    NOT NULL,
  "body"           TEXT                    NOT NULL,
  "image_url"      TEXT,
  "deep_link_path" TEXT,
  "category"       "NotificationCategory"  NOT NULL,
  "is_active"      BOOLEAN                 NOT NULL DEFAULT true,
  "created_at"     TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
  "updated_at"     TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

  CONSTRAINT "notification_templates_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_templates_key_unique" UNIQUE ("key")
);

-- in_app_notifications

CREATE TABLE "in_app_notifications" (
  "id"          UUID                    NOT NULL DEFAULT gen_random_uuid(),
  "user_id"     TEXT                    NOT NULL,
  "actor_id"    TEXT,
  "template_id" UUID,
  "title"       TEXT                    NOT NULL,
  "body"        TEXT                    NOT NULL,
  "image_url"   TEXT,
  "deep_link"   TEXT,
  "data"        JSONB                   NOT NULL DEFAULT '{}',
  "category"    "NotificationCategory"  NOT NULL,
  "is_read"     BOOLEAN                 NOT NULL DEFAULT false,
  "read_at"     TIMESTAMPTZ,
  "created_at"  TIMESTAMPTZ             NOT NULL DEFAULT NOW(),

  CONSTRAINT "in_app_notifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "in_app_notifications_template_id_fkey"
    FOREIGN KEY ("template_id") REFERENCES "notification_templates"("id") ON DELETE SET NULL
);

CREATE INDEX "in_app_notifications_user_id_is_read_idx"   ON "in_app_notifications"("user_id", "is_read");
CREATE INDEX "in_app_notifications_user_id_created_at_idx" ON "in_app_notifications"("user_id", "created_at" DESC);

-- notification_deliveries

CREATE TABLE "notification_deliveries" (
  "id"                    UUID              NOT NULL DEFAULT gen_random_uuid(),
  "in_app_notification_id" UUID             NOT NULL,
  "device_token_id"       UUID,
  "channel"               "DeliveryChannel" NOT NULL,
  "status"                "DeliveryStatus"  NOT NULL DEFAULT 'pending',
  "fcm_message_id"        TEXT,
  "error_code"            TEXT,
  "error_message"         TEXT,
  "sent_at"               TIMESTAMPTZ,
  "delivered_at"          TIMESTAMPTZ,
  "failed_at"             TIMESTAMPTZ,
  "created_at"            TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "updated_at"            TIMESTAMPTZ       NOT NULL DEFAULT NOW(),

  CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_deliveries_notification_fkey"
    FOREIGN KEY ("in_app_notification_id") REFERENCES "in_app_notifications"("id") ON DELETE CASCADE,
  CONSTRAINT "notification_deliveries_device_token_fkey"
    FOREIGN KEY ("device_token_id") REFERENCES "device_tokens"("id") ON DELETE SET NULL
);

CREATE INDEX "notification_deliveries_notification_id_idx" ON "notification_deliveries"("in_app_notification_id");
CREATE INDEX "notification_deliveries_status_created_at_idx" ON "notification_deliveries"("status", "created_at");
