-- Borgs Motorcycle - Go's module: PREMADE DATABASE (SAMPLE DATA - will be replaced by the Excel parts list)
-- XAMPP: open http://localhost/phpmyadmin > Import > choose this file > Go. Safe to run again.
-- Only rows with featured = 1 are shown on the website.

CREATE DATABASE IF NOT EXISTS borgs_db DEFAULT CHARACTER SET utf8mb4;
USE borgs_db;
SET NAMES utf8mb4;

DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS part_groups;
DROP TABLE IF EXISTS brands;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(60) NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE part_groups (            -- Front Lights, Back Lights, Front Wheel, Back Wheel ...
  id          INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name        VARCHAR(60) NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_group (category_id, name),
  CONSTRAINT fk_group_category FOREIGN KEY (category_id) REFERENCES categories(id)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE brands (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(60) NOT NULL UNIQUE,
  featured   TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE products (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  brand_id      INT NOT NULL,
  category_id   INT NOT NULL,
  part_group_id INT NOT NULL,
  size          VARCHAR(60),
  measurements  VARCHAR(120),
  price         DECIMAL(10,2) NOT NULL,
  available     TINYINT(1) NOT NULL DEFAULT 1,
  featured      TINYINT(1) NOT NULL DEFAULT 0,
  description   VARCHAR(500),
  image_url     VARCHAR(255),
  emoji         VARCHAR(10),
  CONSTRAINT fk_prod_brand    FOREIGN KEY (brand_id)      REFERENCES brands(id),
  CONSTRAINT fk_prod_category FOREIGN KEY (category_id)   REFERENCES categories(id),
  CONSTRAINT fk_prod_group    FOREIGN KEY (part_group_id) REFERENCES part_groups(id)
) DEFAULT CHARSET=utf8mb4;

INSERT INTO categories (id, name, sort_order) VALUES (1, 'Car Parts', 1), (2, 'Motorcycle Parts', 2), (3, 'Helmets & Gear', 3), (4, 'Oils & Fluids', 4);
INSERT INTO part_groups (id, category_id, name, sort_order) VALUES (1, 1, 'Front Lights', 1), (2, 1, 'Back Lights', 2), (3, 1, 'Front Wheel', 3), (4, 1, 'Back Wheel', 4), (5, 1, 'Brakes', 5), (6, 2, 'Front Lights', 6), (7, 2, 'Back Lights', 7), (8, 2, 'Front Wheel', 8), (9, 2, 'Back Wheel', 9), (10, 2, 'Brakes', 10), (11, 2, 'Chain & Drive', 11), (12, 3, 'Helmets', 12), (13, 4, 'Engine Oil', 13);
INSERT INTO brands (id, name, featured, sort_order) VALUES (1, 'Honda', 1, 1), (2, 'Yamaha', 1, 2), (3, 'Kawasaki', 1, 3), (4, 'Suzuki', 1, 4), (5, 'Michelin', 1, 5), (6, 'Brembo', 1, 6), (7, 'Bosch', 1, 7), (8, 'Philips', 1, 8), (9, 'Osram', 1, 9), (10, 'Motul', 1, 10), (11, 'KYT', 1, 11), (12, 'Depo', 0, 12), (13, 'NSK', 0, 13), (14, 'KYB', 0, 14), (15, 'Motorstar', 0, 15);

INSERT INTO products (name, brand_id, category_id, part_group_id, size, measurements, price, available, featured, description, emoji) VALUES
('LED Headlight Bulb H4', 8, 1, 1, 'H4', '12V | 60/55W', 1450, 1, 1, 'Bright white LED bulb for high and low beam.', '💡'),
('Halogen Headlight Bulb H7', 9, 1, 1, 'H7', '12V | 55W', 520, 1, 1, 'Reliable halogen bulb with a longer service life.', '💡'),
('LED Tail Light Assembly', 12, 1, 2, 'Pair (L+R)', '420 x 120 mm', 3200, 1, 1, 'Complete left and right tail light set.', '🔴'),
('Brake Light Bulb', 8, 1, 2, 'P21W', '12V | 21W', 180, 1, 1, 'Single-filament brake and reverse light bulb.', '🔴'),
('All-Season Tire (Front)', 5, 1, 3, '185/65 R15', 'Width 185 mm | Rim 15 in', 4800, 1, 1, 'Quiet, long-wearing all-season tire.', '🛞'),
('Wheel Bearing Kit', 13, 1, 3, '35 mm bore', '35 x 72 x 33 mm', 1900, 1, 1, 'Sealed front wheel bearing kit.', '⚙️'),
('All-Season Tire (Rear)', 5, 1, 4, '195/65 R15', 'Width 195 mm | Rim 15 in', 5200, 1, 1, 'Stable rear tire with strong wet grip.', '🛞'),
('Rear Shock Absorber', 14, 1, 4, 'Standard', 'Length 380 mm (extended)', 2800, 1, 0, 'Gas-charged rear shock absorber.', '🔧'),
('Front Brake Pad Set', 7, 1, 5, 'Front axle', '120 x 52 x 17 mm', 1650, 1, 1, 'Low-dust ceramic brake pads.', '🛑'),
('Brake Disc Rotor', 6, 1, 5, '280 mm dia', '280 mm dia | 22 mm thick', 3900, 1, 1, 'Ventilated brake disc rotor.', '💿'),
('Motorcycle LED Headlight', 9, 2, 6, 'H4', '12V | 35W', 980, 1, 1, 'Compact LED headlight for motorcycles.', '💡'),
('Universal LED Tail Light', 15, 2, 7, 'Universal', '12V | 110 x 45 mm', 750, 1, 1, 'Slim LED tail and brake light.', '🔴'),
('Sport Tire (Front)', 5, 2, 8, '110/70-17', 'Width 110 mm | Rim 17 in', 2900, 1, 1, 'Sport compound front tire.', '🛞'),
('Sport Tire (Rear)', 5, 2, 9, '140/70-17', 'Width 140 mm | Rim 17 in', 3400, 1, 1, 'Sport compound rear tire.', '🛞'),
('Front Brake Disc', 2, 2, 10, '282 mm dia', '282 mm dia | 4 mm thick', 2200, 1, 1, 'Stainless front brake disc.', '💿'),
('Drive Chain Set', 1, 2, 11, '428H / 120L', 'Pitch 12.7 mm | 120 links', 1800, 1, 1, 'Chain and sprocket set.', '⛓️'),
('Full Face Helmet', 11, 3, 12, 'M', 'Head 57-58 cm', 3500, 1, 1, 'Full face helmet with anti-fog visor.', '🪖'),
('Full Face Helmet', 11, 3, 12, 'L', 'Head 59-60 cm', 3500, 0, 1, 'Full face helmet with anti-fog visor.', '🪖'),
('Engine Oil 10W-40', 10, 4, 13, '1 L', 'Viscosity 10W-40', 650, 1, 1, 'Semi-synthetic motorcycle engine oil.', '🛢️'),
('Engine Oil 5W-30', 10, 4, 13, '4 L', 'Viscosity 5W-30', 1850, 1, 0, 'Fully synthetic car engine oil.', '🛢️');
