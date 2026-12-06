-- Borgs Motors Website (borgs-motors project) - schema.sql
-- phpMyAdmin: Import this file FIRST, then seed.sql. Safe to run again (it rebuilds the tables).

CREATE DATABASE IF NOT EXISTS borgs_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE borgs_db;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS part_groups;
DROP TABLE IF EXISTS brands;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- Staff / admin accounts (customers do not log in)
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  role          ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MODULE 1: business information
CREATE TABLE branches (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  address    VARCHAR(255) NOT NULL,
  phone      VARCHAR(30),
  hours      VARCHAR(120),
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MODULE 2: product catalog
CREATE TABLE categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(60) NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE part_groups (            -- Front Lights, Back Lights, Front Wheel, Tires, Rims ...
  id          INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name        VARCHAR(60) NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_group (category_id, name),
  CONSTRAINT fk_group_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE brands (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(60) NOT NULL UNIQUE,
  featured   TINYINT(1) NOT NULL DEFAULT 0,   -- 1 = shown in the "Featured brands" bar
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE products (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(160) NOT NULL,
  brand_id      INT NOT NULL,
  category_id   INT NOT NULL,
  part_group_id INT NOT NULL,
  fits          VARCHAR(40),                  -- motorcycle make the part fits (Honda, Yamaha ...) or NULL
  size          VARCHAR(60),
  measurements  VARCHAR(120),
  price         DECIMAL(10,2) NOT NULL,
  stock         INT NOT NULL DEFAULT 0,
  featured      TINYINT(1) NOT NULL DEFAULT 0, -- 1 = shown on the website (featured products only)
  active        TINYINT(1) NOT NULL DEFAULT 1, -- 0 = hidden / discontinued, cannot be ordered
  description   VARCHAR(500),
  image_url     VARCHAR(255),
  emoji         VARCHAR(10),
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_visible (featured, active),
  KEY idx_group (part_group_id),
  CONSTRAINT fk_prod_brand    FOREIGN KEY (brand_id)      REFERENCES brands(id),
  CONSTRAINT fk_prod_category FOREIGN KEY (category_id)   REFERENCES categories(id),
  CONSTRAINT fk_prod_group    FOREIGN KEY (part_group_id) REFERENCES part_groups(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- MODULE 3: order requests
CREATE TABLE orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  order_no       VARCHAR(30) NOT NULL UNIQUE,
  customer_name  VARCHAR(100) NOT NULL,
  contact_number VARCHAR(20)  NOT NULL,
  notes          VARCHAR(500),
  status         ENUM('new','contacted','completed','cancelled') NOT NULL DEFAULT 'new',
  total          DECIMAL(12,2) NOT NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_status (status),
  KEY idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE order_items (               -- price/name are COPIED at order time, so later price changes do not alter old orders
  id           INT AUTO_INCREMENT PRIMARY KEY,
  order_id     INT NOT NULL,
  product_id   INT NOT NULL,
  product_name VARCHAR(160) NOT NULL,
  brand        VARCHAR(60),
  size         VARCHAR(60),
  unit_price   DECIMAL(10,2) NOT NULL,
  quantity     INT NOT NULL,
  line_total   DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_item_order   FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_item_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
