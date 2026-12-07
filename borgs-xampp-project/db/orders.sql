-- Repolidon's module: checkout orders. Safe to run again (does not touch Go's tables).
USE borgs_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  customer_name  VARCHAR(120) NOT NULL,
  contact_number VARCHAR(20)  NOT NULL,
  status         ENUM('PENDING','CONTACTED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  order_id     INT NOT NULL,
  product_id   INT NOT NULL,            -- no foreign key on purpose (products is re-created on import)
  product_name VARCHAR(120) NOT NULL,   -- name and price are saved as they were when the order was made
  unit_price   DECIMAL(10,2) NOT NULL,
  quantity     INT NOT NULL,
  CONSTRAINT fk_item_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4;