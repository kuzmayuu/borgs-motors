-- Canoy: Service Booking tables. Import in phpMyAdmin AFTER borgs_db.sql and canoy_services.sql.
-- Re-importing this file recreates the booking tables (it deletes existing bookings).
-- No foreign keys on purpose: bookings keep a copy of the branch and service names, so
-- re-importing branches/services never breaks them.

USE borgs_db;

DROP TABLE IF EXISTS service_bookings;
DROP TABLE IF EXISTS booking_settings;

-- One row of shop rules. TODO: confirm the real opening hours and capacity with the client,
-- then edit this row in phpMyAdmin (no code change needed).
CREATE TABLE booking_settings (
  id                TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  open_time         TIME NOT NULL,
  close_time        TIME NOT NULL,
  slot_minutes      SMALLINT UNSIGNED NOT NULL,   -- length of one booking slot
  capacity_per_slot TINYINT UNSIGNED NOT NULL,    -- motorcycles a branch can take per slot
  closed_weekdays   VARCHAR(20) NOT NULL,         -- 0 = Sunday ... 6 = Saturday, comma separated ('' = open every day)
  max_days_ahead    SMALLINT UNSIGNED NOT NULL    -- how far ahead customers may book
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO booking_settings (id, open_time, close_time, slot_minutes, capacity_per_slot, closed_weekdays, max_days_ahead)
VALUES (1, '08:00:00', '17:00:00', 60, 2, '0', 30);

CREATE TABLE service_bookings (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  reference      VARCHAR(20)  NOT NULL UNIQUE,
  branch_id      INT UNSIGNED NOT NULL,
  branch_name    VARCHAR(200) NOT NULL,
  service_id     INT UNSIGNED NOT NULL,
  service_name   VARCHAR(120) NOT NULL,
  customer_name  VARCHAR(120) NOT NULL,
  contact_number VARCHAR(20)  NOT NULL,
  motorcycle     VARCHAR(120) NOT NULL,
  notes          VARCHAR(500) NULL,
  booking_date   DATE NOT NULL,
  slot_time      TIME NOT NULL,
  status         ENUM('pending','confirmed','completed','cancelled') NOT NULL DEFAULT 'pending',
  admin_note     VARCHAR(300) NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_slot (branch_id, booking_date, slot_time, status),
  KEY idx_phone (contact_number, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
