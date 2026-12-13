CREATE TABLE IF NOT EXISTS page_stats (
 day TEXT NOT NULL, page TEXT NOT NULL, device TEXT NOT NULL,
 views INTEGER NOT NULL DEFAULT 0, sessions INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(day,page,device)
);
CREATE TABLE IF NOT EXISTS contacts (
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
 name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', topic TEXT NOT NULL,
 message TEXT NOT NULL, consent_version TEXT NOT NULL,
 other_purpose TEXT NOT NULL DEFAULT '', rating INTEGER CHECK (rating BETWEEN 1 AND 5), feedback TEXT NOT NULL DEFAULT '', notification_ready INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS contacts_created ON contacts(created_at);
CREATE TABLE IF NOT EXISTS notification_jobs (
 contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('owner','ack')),
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','accepted','failed')),
 created INTEGER NOT NULL DEFAULT (unixepoch()),
 due INTEGER NOT NULL DEFAULT (unixepoch()), attempts INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(contact_id,kind)
);
CREATE INDEX IF NOT EXISTS notification_due ON notification_jobs(state,due);
CREATE INDEX IF NOT EXISTS contacts_email ON contacts(email,created_at);
CREATE TRIGGER IF NOT EXISTS queue_contact_mail AFTER INSERT ON contacts WHEN NEW.notification_ready=1 BEGIN
 INSERT INTO notification_jobs(contact_id,kind) SELECT NEW.id,'owner' WHERE (SELECT COUNT(*) FROM notification_jobs WHERE kind='owner' AND created>=unixepoch()-86400)<50;
 INSERT INTO notification_jobs(contact_id,kind) SELECT NEW.id,'ack' WHERE (SELECT COUNT(*) FROM notification_jobs WHERE kind='ack' AND created>=unixepoch()-86400)<50 AND NOT EXISTS (
 SELECT 1 FROM notification_jobs j JOIN contacts c ON c.id=j.contact_id
 WHERE j.kind='ack' AND c.email=NEW.email AND j.created>=unixepoch()-86400);
END;
CREATE TRIGGER IF NOT EXISTS delete_contact_mail AFTER DELETE ON contacts BEGIN
 DELETE FROM notification_jobs WHERE contact_id=OLD.id;
END;
