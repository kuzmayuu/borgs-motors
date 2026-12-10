-- Repolidon's module, part 2: payments, receipts and low-stock alerts.
-- Import AFTER repolidon_orders.sql. Safe to run again (it never deletes anything and never touches Go's tables).
USE borgs_db;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  order_id         INT NOT NULL UNIQUE,                       -- one payment per order
  transaction_code VARCHAR(30) NOT NULL UNIQUE,               -- TXN-YYYYMMDD-#### (the number restarts every day)
  method           ENUM('cash','ewallet') NOT NULL,
  amount_due       DECIMAL(12,2) NOT NULL,                    -- computed on the server from the order lines
  amount_tendered  DECIMAL(12,2) NOT NULL,                    -- cash given; for e-wallet it equals amount_due
  change_due       DECIMAL(12,2) NOT NULL DEFAULT 0,
  provider         VARCHAR(30) NULL,                          -- 'GCash' for e-wallet
  reference_no     VARCHAR(60) NULL,                          -- e-wallet reference number
  paid_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id)
) DEFAULT CHARSET=utf8mb4;

-- Low-stock threshold per product. A product with no row here uses the default (3, see StockRepository::DEFAULT_THRESHOLD).
-- No foreign key on purpose: products is re-created when go_products.sql is imported.
CREATE TABLE IF NOT EXISTS stock_settings (
  product_id          INT UNSIGNED NOT NULL PRIMARY KEY,
  low_stock_threshold INT NOT NULL DEFAULT 3
) DEFAULT CHARSET=utf8mb4;

-- Created when a payment brings a product's stock down to its threshold (or below).
CREATE TABLE IF NOT EXISTS stock_alerts (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  product_id        INT UNSIGNED NOT NULL,
  product_name      VARCHAR(255) NOT NULL,                    -- kept as it was when the alert was created
  quantity_at_alert INT NOT NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved          TINYINT(1) NOT NULL DEFAULT 0,
  KEY idx_alerts_open (resolved, product_id)
) DEFAULT CHARSET=utf8mb4;
