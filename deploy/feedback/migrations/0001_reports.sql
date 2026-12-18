CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, fingerprint TEXT UNIQUE NOT NULL, origin TEXT NOT NULL, received INTEGER NOT NULL, payload TEXT);
CREATE INDEX IF NOT EXISTS reports_origin ON reports(origin,received);
CREATE INDEX IF NOT EXISTS reports_pending ON reports(received) WHERE payload IS NOT NULL;
CREATE INDEX IF NOT EXISTS reports_done ON reports(received) WHERE payload IS NULL;
