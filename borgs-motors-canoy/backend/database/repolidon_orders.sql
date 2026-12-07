-- Repolidon's module: orders + admin login.
-- Import AFTER borgs_db.sql and go_products.sql. Safe to run again (it never touches Go's tables).
USE borgs_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  reference_number VARCHAR(30)  NOT NULL UNIQUE,            -- shown to the customer, e.g. BM-20261207-K7P4TX
  customer_name    VARCHAR(120) NOT NULL,
  contact_number   VARCHAR(20)  NOT NULL,
  status           ENUM('pending','contacted','completed','cancelled') NOT NULL DEFAULT 'pending',
  total            DECIMAL(12,2) NOT NULL DEFAULT 0,        -- computed on the server from database prices
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  order_id     INT NOT NULL,
  product_id   INT NOT NULL,            -- no foreign key on purpose: products is re-created when go_products.sql is imported
  product_name VARCHAR(255) NOT NULL,   -- name and price are kept exactly as they were when the order was made
  unit_price   DECIMAL(10,2) NOT NULL,
  quantity     INT NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS admins (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,                      -- password_hash() output, never the real password
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4;
