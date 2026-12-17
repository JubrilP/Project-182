CREATE TABLE IF NOT EXISTS project182_push_devices (
 user_id TEXT NOT NULL,
 device_id TEXT NOT NULL,
 endpoint TEXT NOT NULL,
 p256dh TEXT NOT NULL,
 auth TEXT NOT NULL,
 preview INTEGER NOT NULL DEFAULT 0,
 updated_at INTEGER NOT NULL,
 PRIMARY KEY (user_id, device_id)
);
