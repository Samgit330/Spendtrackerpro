-- ============================================================
-- Smart Expense Tracker – MySQL Schema (run once as root)
--   mysql -u root -p < schema.sql
-- ============================================================
CREATE DATABASE IF NOT EXISTS smart_expense_tracker
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_expense_tracker;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  currency      VARCHAR(10)  NOT NULL DEFAULT 'INR',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
);

CREATE TABLE IF NOT EXISTS categories (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name    VARCHAR(50)  NOT NULL,
  type    ENUM('income','expense') NOT NULL,
  color   VARCHAR(7)   NOT NULL DEFAULT '#6366f1',
  icon    VARCHAR(30)  NOT NULL DEFAULT 'wallet',
  CONSTRAINT fk_categories_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_category (user_id, type, name)
);

CREATE TABLE IF NOT EXISTS transactions (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  category_id    INT NULL,
  type           ENUM('income','expense') NOT NULL,
  amount         DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  description    VARCHAR(255) NOT NULL DEFAULT '',
  tx_date        DATE NOT NULL,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'other',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tx_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_tx_category FOREIGN KEY (category_id)
    REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_tx_user_date (user_id, tx_date),
  INDEX idx_tx_category (category_id)
);

CREATE TABLE IF NOT EXISTS budgets (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  category_id  INT NOT NULL,
  month        CHAR(7) NOT NULL,               -- 'YYYY-MM'
  limit_amount DECIMAL(12,2) NOT NULL CHECK (limit_amount > 0),
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_budget_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_budget_cat FOREIGN KEY (category_id)
    REFERENCES categories(id) ON DELETE CASCADE,
  UNIQUE KEY uq_budget (user_id, category_id, month)
);
