CREATE TABLE IF NOT EXISTS page_stats (
 day TEXT NOT NULL, page TEXT NOT NULL, device TEXT NOT NULL,
 views INTEGER NOT NULL DEFAULT 0, sessions INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(day,page,device)
);
CREATE TABLE IF NOT EXISTS contacts (
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
 name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', topic TEXT NOT NULL,
 message TEXT NOT NULL, consent_version TEXT NOT NULL,
 other_purpose TEXT NOT NULL DEFAULT '', rating INTEGER CHECK (rating BETWEEN 1 AND 5), feedback TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS contacts_created ON contacts(created_at);
