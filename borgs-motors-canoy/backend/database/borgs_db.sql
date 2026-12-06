-- Borg's Motors database (XAMPP MySQL / MariaDB)
-- Import in phpMyAdmin: Import tab -> choose this file -> Go.
-- Canoy's tables: business_info, contact_numbers, branches.
-- Go and Repolidon: add your own tables in your own .sql files (e.g. products.sql, orders.sql).

CREATE DATABASE IF NOT EXISTS borgs_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE borgs_db;

DROP TABLE IF EXISTS contact_numbers;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS business_info;

CREATE TABLE business_info (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  full_name     VARCHAR(200)  NOT NULL,
  tagline       VARCHAR(200)  NOT NULL,
  intro         VARCHAR(500)  NOT NULL,
  city          VARCHAR(100)  NOT NULL,
  email         VARCHAR(150)  NULL,
  facebook_name VARCHAR(200)  NULL,
  facebook_url  VARCHAR(500)  NULL,
  about         TEXT          NOT NULL  -- paragraphs separated by a blank line
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE contact_numbers (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number     VARCHAR(30) NOT NULL,
  carrier    VARCHAR(30) NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE branches (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  area       VARCHAR(60)  NOT NULL,
  name       VARCHAR(200) NOT NULL,
  address    VARCHAR(255) NOT NULL,
  map_url    VARCHAR(500) NULL,
  hours      VARCHAR(120) NULL,   -- NULL until the client provides operating hours
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO business_info (name, full_name, tagline, intro, city, email, facebook_name, facebook_url, about) VALUES (
  'Borg''s Motors',
  'Borg''s Motor Parts & Accessories',
  'Ride ready. Request your parts online.',
  'Browse motorcycle parts and accessories, then send an order request. Our Davao City branches will contact you to confirm availability, payment and pickup.',
  'Davao City',
  'borgs.motorcycleparts@gmail.com',
  'Borg''s Motor Parts & Accessories',
  'https://www.facebook.com/profile.php?id=100075806245685',
  'Borg''s Motorcycle Parts & Accessories is a locally established motorcycle parts and accessories shop in Davao City that started its journey after the COVID-19 pandemic. What began as a business venture has grown into a trusted destination for motorcycle riders looking for quality parts, accessories, and reliable automotive products.

Through dedication, hard work, and commitment to customer satisfaction, Borg''s continues to expand its reach with three branches located in Quimpo Boulevard, Matina Aplaya, and Cabantian, Davao City.

Today, we strive to provide customers with quality products, dependable service, and a convenient shopping experience. Whether you''re maintaining, repairing, or upgrading your motorcycle, Borg''s is here to help keep you moving.'
);

INSERT INTO contact_numbers (number, carrier, sort_order) VALUES
  ('0956 150 6729', 'Globe', 1),
  ('0916 374 1398', 'Globe', 2),
  ('0969 161 0036', 'Smart', 3),
  ('0981 637 4138', 'Smart', 4);

INSERT INTO branches (area, name, address, map_url, hours, sort_order) VALUES
  ('Quimpo',
   'Borg''s Motorcycle Parts & Accessories - Quimpo Branch',
   'Door 2, Coronet Building, Quimpo Blvd, Davao City',
   'https://maps.app.goo.gl/idSQBCm2vvqFvymE8', NULL, 1),
  ('Matina Aplaya',
   'Borg''s Motor Parts & Accessories & Borg''s Battery and Tires Care Center - Matina Aplaya Branch',
   'Maharlika Village, Matina Aplaya, Davao City',
   'https://maps.app.goo.gl/zEXFuYZpof6TEPyJ7', NULL, 2),
  ('Cabantian',
   'Decoy Borg''s Motor Parts & Accessories - Cabantian Branch',
   'Cabantian, Davao City',
   'https://maps.app.goo.gl/s77H6WegbKNeCM5k6', NULL, 3);
