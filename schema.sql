CREATE TABLE IF NOT EXISTS lots (
  id            TEXT PRIMARY KEY,      -- e.g. O-12, C-35
  flat          TEXT,                  -- owner flat, e.g. A-907
  name          TEXT,
  phone         TEXT,
  pin_hash      TEXT,                  -- NULL = not yet claimed
  verified      INTEGER DEFAULT 0,     -- 1 once owner claimed with PIN
  vacant_from   INTEGER,               -- epoch ms
  vacant_until  INTEGER,               -- epoch ms; NULL/past = occupied
  vacant_note   TEXT,
  booked_flat   TEXT,
  booked_phone  TEXT,
  booked_vehicle TEXT,
  booked_until  INTEGER,
  fails         INTEGER DEFAULT 0,
  locked_until  INTEGER,
  updated_at    INTEGER
);

INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-20', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-19', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-18', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-17', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-16', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-15', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-14', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-13', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-12', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-11', 'A-907');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-10', 'A-907');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-9', 'A-407');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-8', 'A-307');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-7', 'A-207');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-6', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-5', 'A-504');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-4', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-3', 'A-1007');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-2', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-1', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-21', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-22', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-23', 'A-1503');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-24', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-25', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-26', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-27', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-28', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-29', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-30', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-31', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-32', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-33', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-34', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-35', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-36', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-37', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-38', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-39', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-40', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-41', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-42', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-43', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-44', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-45', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-46', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-47', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-48', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-49', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-50', 'A-604');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-51', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-52', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('O-53', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-51', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-50', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-49', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-48', 'A-707');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-47', 'A-1101');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-46', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-45', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-44', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-43', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-42', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-41', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-40', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-39', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-38', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-37', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-36', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-35', 'A-1207');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-34', 'A-608');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-33', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-32', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-31', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-30', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-29', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-28', 'A-905');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-27', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-26', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-25', 'A-404');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-24', 'A-508');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-23', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-22', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-21', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-20', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-19', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-18', 'A-1108');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-17', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-16', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-15', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-14', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-13', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-12', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-11', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-10', 'A-605');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-9', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-8', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-7', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-6', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-5', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-4', 'A-607');
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-3', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-2', NULL);
INSERT OR IGNORE INTO lots (id, flat) VALUES ('C-1', NULL);
