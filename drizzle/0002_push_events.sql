CREATE TABLE IF NOT EXISTS project182_push_events (
 user_id TEXT NOT NULL,
 event_id TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 PRIMARY KEY (user_id, event_id)
);
