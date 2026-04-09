-- ============================================================
--  JewelOne1 Jewellery Management System
--  Database Schema - MySQL
--  Developed by: H&H Techcloud - 0768456788
-- ============================================================

CREATE DATABASE IF NOT EXISTS jewelone1_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE jewelone1_db;

-- ============================================================
-- 1. USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  user_id       INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100),
  phone         VARCHAR(20),
  role          ENUM('owner', 'admin', 'staff') DEFAULT 'staff',
  is_active     BOOLEAN DEFAULT TRUE,
  last_login    DATETIME,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- 2. CATEGORIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  category_id   INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description   TEXT,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO categories (category_name, description) VALUES
  ('Kandyan',        'Traditional Kandyan jewellery'),
  ('Modern Kandyan', 'Modern style Kandyan jewellery'),
  ('Indian',         'Indian style jewellery'),
  ('Fancy',          'Fancy / party jewellery');

-- ============================================================
-- 3. ITEMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS items (
  item_id        INT AUTO_INCREMENT PRIMARY KEY,
  category_id    INT NOT NULL,
  item_name      VARCHAR(150) NOT NULL,
  barcode        VARCHAR(100) UNIQUE,
  description    TEXT,
  rental_price   DECIMAL(10,2) DEFAULT 0.00,
  selling_price  DECIMAL(10,2) DEFAULT 0.00,
  quantity       INT DEFAULT 0,
  image_url      VARCHAR(255),
  status         ENUM('available','rented','damaged','sold') DEFAULT 'available',
  low_stock_alert INT DEFAULT 2,
  created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT
);

-- ============================================================
-- 4. CUSTOMERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS customers (
  customer_id   INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(150) NOT NULL,
  phone         VARCHAR(20) NOT NULL,
  address       TEXT,
  nic           VARCHAR(20),
  email         VARCHAR(100),
  total_rentals INT DEFAULT 0,
  notes         TEXT,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- 5. SALES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS sales (
  sale_id        INT AUTO_INCREMENT PRIMARY KEY,
  invoice_no     VARCHAR(30) NOT NULL UNIQUE,
  customer_id    INT,
  user_id        INT NOT NULL,
  sale_date      DATETIME DEFAULT CURRENT_TIMESTAMP,
  subtotal       DECIMAL(10,2) DEFAULT 0.00,
  discount       DECIMAL(10,2) DEFAULT 0.00,
  total_amount   DECIMAL(10,2) DEFAULT 0.00,
  payment_method ENUM('cash','card','transfer') DEFAULT 'cash',
  notes          TEXT,
  created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL,
  FOREIGN KEY (user_id)     REFERENCES users(user_id)         ON DELETE RESTRICT
);

-- ============================================================
-- 6. SALE ITEMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS sale_items (
  sale_item_id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id      INT NOT NULL,
  item_id      INT NOT NULL,
  quantity     INT NOT NULL DEFAULT 1,
  unit_price   DECIMAL(10,2) NOT NULL,
  discount     DECIMAL(10,2) DEFAULT 0.00,
  total_price  DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (sale_id) REFERENCES sales(sale_id)  ON DELETE CASCADE,
  FOREIGN KEY (item_id) REFERENCES items(item_id)  ON DELETE RESTRICT
);

-- ============================================================
-- 7. RENTALS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS rentals (
  rental_id      INT AUTO_INCREMENT PRIMARY KEY,
  rental_no      VARCHAR(30) NOT NULL UNIQUE,
  customer_id    INT NOT NULL,
  user_id        INT NOT NULL,
  rent_date      DATETIME DEFAULT CURRENT_TIMESTAMP,
  due_date       DATETIME NOT NULL,
  return_date    DATETIME,
  rental_fee     DECIMAL(10,2) DEFAULT 0.00,
  deposit_amount DECIMAL(10,2) DEFAULT 0.00,
  late_fee       DECIMAL(10,2) DEFAULT 0.00,
  total_amount   DECIMAL(10,2) DEFAULT 0.00,
  status         ENUM('active','returned','overdue','partial') DEFAULT 'active',
  sms_sent       BOOLEAN DEFAULT FALSE,
  notes          TEXT,
  created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE RESTRICT,
  FOREIGN KEY (user_id)     REFERENCES users(user_id)         ON DELETE RESTRICT
);

-- ============================================================
-- 8. RENTAL ITEMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS rental_items (
  rental_item_id INT AUTO_INCREMENT PRIMARY KEY,
  rental_id      INT NOT NULL,
  item_id        INT NOT NULL,
  quantity       INT NOT NULL DEFAULT 1,
  rental_price   DECIMAL(10,2) NOT NULL,
  returned_qty   INT DEFAULT 0,
  item_status    ENUM('rented','returned','damaged') DEFAULT 'rented',
  FOREIGN KEY (rental_id) REFERENCES rentals(rental_id) ON DELETE CASCADE,
  FOREIGN KEY (item_id)   REFERENCES items(item_id)     ON DELETE RESTRICT
);

-- ============================================================
-- 9. DEPOSITS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS deposits (
  deposit_id      INT AUTO_INCREMENT PRIMARY KEY,
  rental_id       INT NOT NULL UNIQUE,
  amount_paid     DECIMAL(10,2) NOT NULL,
  amount_refunded DECIMAL(10,2) DEFAULT 0.00,
  refund_date     DATETIME,
  refund_status   ENUM('pending','refunded','forfeited') DEFAULT 'pending',
  notes           TEXT,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rental_id) REFERENCES rentals(rental_id) ON DELETE CASCADE
);

-- ============================================================
-- 10. PAYMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  payment_id     INT AUTO_INCREMENT PRIMARY KEY,
  reference_type ENUM('sale','rental') NOT NULL,
  reference_id   INT NOT NULL,
  amount         DECIMAL(10,2) NOT NULL,
  payment_method ENUM('cash','card','transfer') DEFAULT 'cash',
  payment_date   DATETIME DEFAULT CURRENT_TIMESTAMP,
  received_by    INT,
  notes          TEXT,
  FOREIGN KEY (received_by) REFERENCES users(user_id) ON DELETE SET NULL
);

-- ============================================================
-- 11. SMS LOGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS sms_logs (
  sms_id       INT AUTO_INCREMENT PRIMARY KEY,
  rental_id    INT,
  customer_id  INT,
  phone_number VARCHAR(20) NOT NULL,
  message      TEXT NOT NULL,
  sms_type     ENUM('overdue','reminder','low_stock','daily_summary','other') DEFAULT 'other',
  status       ENUM('sent','failed','pending') DEFAULT 'pending',
  sent_at      DATETIME,
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rental_id)   REFERENCES rentals(rental_id)     ON DELETE SET NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL
);

-- ============================================================
-- 12. REPORTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS reports (
  report_id    INT AUTO_INCREMENT PRIMARY KEY,
  report_type  ENUM('daily_sales','monthly_sales','yearly_sales',
                    'rental','profit','stock','most_rented',
                    'customer_rental') NOT NULL,
  generated_by INT,
  file_path    VARCHAR(255),
  date_from    DATE,
  date_to      DATE,
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (generated_by) REFERENCES users(user_id) ON DELETE SET NULL
);

-- ============================================================
-- 13. BACKUPS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS backups (
  backup_id   INT AUTO_INCREMENT PRIMARY KEY,
  backup_type ENUM('automatic','manual') DEFAULT 'automatic',
  file_name   VARCHAR(255),
  file_size   BIGINT,
  status      ENUM('success','failed') DEFAULT 'success',
  created_by  INT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
);

-- ============================================================
-- 14. NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  type            ENUM('overdue','low_stock','return_reminder','general') NOT NULL,
  title           VARCHAR(150) NOT NULL,
  message         TEXT NOT NULL,
  reference_type  ENUM('rental','item','sale') DEFAULT NULL,
  reference_id    INT DEFAULT NULL,
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- VIEWS
-- ============================================================
CREATE OR REPLACE VIEW view_active_rentals AS
SELECT
  r.rental_id,
  r.rental_no,
  c.full_name    AS customer_name,
  c.phone        AS customer_phone,
  r.rent_date,
  r.due_date,
  r.status,
  r.rental_fee,
  r.deposit_amount,
  DATEDIFF(NOW(), r.due_date) AS days_overdue
FROM rentals r
JOIN customers c ON r.customer_id = c.customer_id
WHERE r.status IN ('active','overdue');

CREATE OR REPLACE VIEW view_low_stock AS
SELECT
  i.item_id,
  i.item_name,
  i.barcode,
  c.category_name,
  i.quantity,
  i.low_stock_alert
FROM items i
JOIN categories c ON i.category_id = c.category_id
WHERE i.quantity <= i.low_stock_alert
  AND i.status != 'sold';

CREATE OR REPLACE VIEW view_daily_sales AS
SELECT
  DATE(sale_date)   AS sale_day,
  COUNT(*)          AS total_invoices,
  SUM(total_amount) AS total_revenue,
  SUM(discount)     AS total_discount
FROM sales
GROUP BY DATE(sale_date)
ORDER BY sale_day DESC;

-- ============================================================
-- DEFAULT ADMIN USER
-- Password: admin123
-- ============================================================
INSERT IGNORE INTO users (username, password_hash, full_name, role) VALUES (
  'admin',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.',
  'Shop Owner',
  'owner'
);