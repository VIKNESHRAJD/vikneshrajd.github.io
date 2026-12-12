-- Apply once to the existing V6.1.0 D1 database, before redeploying the Worker.
ALTER TABLE contacts ADD COLUMN other_purpose TEXT NOT NULL DEFAULT '';
ALTER TABLE contacts ADD COLUMN rating INTEGER CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE contacts ADD COLUMN feedback TEXT NOT NULL DEFAULT '';
