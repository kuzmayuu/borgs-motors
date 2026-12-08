-- Canoy: services table for the Services page and the Home "Repair & Service" band.
-- Import in phpMyAdmin (Import tab) AFTER borgs_db.sql. Safe to re-import: it recreates only this table.
-- is_main = 1: the services the client offers. is_main = 0: typical jobs shown as a checklist.
-- TODO: confirm the descriptions and the typical jobs with the client.

USE borgs_db;

DROP TABLE IF EXISTS services;

CREATE TABLE services (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(300) NULL,
  is_main     TINYINT(1)   NOT NULL DEFAULT 1,
  sort_order  INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO services (name, description, is_main, sort_order) VALUES
  ('Motorcycle Repairs', 'Diagnosis and repair to get your motorcycle running right again.', 1, 1),
  ('Reconditioning',     'Bringing a worn motorcycle back to good, dependable condition.', 1, 2),
  ('Overhaul',           'Complete engine and component overhaul for lasting performance.', 1, 3),
  ('General Check-Up',   NULL, 0, 1),
  ('Tune-Up',            NULL, 0, 2),
  ('Oil Change',         NULL, 0, 3),
  ('Brake Service',      NULL, 0, 4),
  ('Engine Repair',      NULL, 0, 5);
