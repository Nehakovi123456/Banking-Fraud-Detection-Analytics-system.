-- Active: 1784699350759@@127.0.0.1@3306
-- ====================================================================
-- Banking & Fraud Detection Analytics System - Schema Definition
-- Database: banking_db
-- ====================================================================

CREATE DATABASE IF NOT EXISTS banking_db;
USE banking_db;

-- 1. Branches Table
CREATE TABLE IF NOT EXISTS Branches (
    branch_id INT AUTO_INCREMENT PRIMARY KEY,
    branch_name VARCHAR(100) NOT NULL,
    city VARCHAR(50) NOT NULL,
    manager VARCHAR(100) NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL UNIQUE
);

-- 2. Customers Table
CREATE TABLE IF NOT EXISTS Customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    dob DATE NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    city VARCHAR(50) NOT NULL,
    state VARCHAR(50) NOT NULL,
    occupation VARCHAR(50),
    annual_income DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    kyc_status ENUM('Pending', 'Verified', 'Failed') NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Accounts Table
CREATE TABLE IF NOT EXISTS Accounts (
    account_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    branch_id INT NOT NULL,
    account_type ENUM('Savings', 'Current', 'Salary') NOT NULL,
    balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    status ENUM('Active', 'Inactive', 'Closed') NOT NULL DEFAULT 'Active',
    opened_date DATE NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES Branches(branch_id) ON DELETE RESTRICT
);

-- 4. Transactions Table
CREATE TABLE IF NOT EXISTS Transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT NOT NULL,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    transaction_type ENUM('Deposit', 'Withdrawal', 'Transfer Out', 'Transfer In') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    mode ENUM('UPI', 'ATM', 'NEFT', 'RTGS', 'Cash', 'Online') NOT NULL,
    status ENUM('Success', 'Failed', 'Pending') NOT NULL DEFAULT 'Pending',
    merchant_name VARCHAR(100) DEFAULT NULL,
    location VARCHAR(100) NOT NULL,
    FOREIGN KEY (account_id) REFERENCES Accounts(account_id) ON DELETE CASCADE
);

-- 5. Loans Table
CREATE TABLE IF NOT EXISTS Loans (
    loan_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    loan_type ENUM('Home', 'Personal', 'Car', 'Education', 'Business') NOT NULL,
    loan_amount DECIMAL(15, 2) NOT NULL,
    interest_rate DECIMAL(5, 2) NOT NULL,
    approval_status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
    emi DECIMAL(15, 2) NOT NULL,
    start_date DATE NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) ON DELETE CASCADE
);

-- 6. Credit Cards Table
CREATE TABLE IF NOT EXISTS CreditCards (
    card_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    card_type ENUM('Gold', 'Platinum', 'Signature') NOT NULL,
    credit_limit DECIMAL(15, 2) NOT NULL,
    available_limit DECIMAL(15, 2) NOT NULL,
    status ENUM('Active', 'Blocked', 'Expired') NOT NULL DEFAULT 'Active',
    FOREIGN KEY (customer_id) REFERENCES Customers(customer_id) ON DELETE CASCADE
);

-- 7. Fraud Alerts Table
CREATE TABLE IF NOT EXISTS FraudAlerts (
    alert_id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id INT NOT NULL,
    fraud_reason VARCHAR(255) NOT NULL,
    risk_level ENUM('Low', 'Medium', 'High') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES Transactions(transaction_id) ON DELETE CASCADE
);

-- Helper Staging Table for Real-time Fraud Detection (Avoids Mutating Table Error)
CREATE TABLE IF NOT EXISTS RecentTransactions (
    recent_id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT NOT NULL,
    customer_id INT NOT NULL,
    transaction_date TIMESTAMP NOT NULL,
    location VARCHAR(100) NOT NULL,
    INDEX idx_recent_account (account_id, transaction_date),
    INDEX idx_recent_customer (customer_id, transaction_date)
);

-- System Audit Log Table
CREATE TABLE IF NOT EXISTS SystemAuditLog (
    audit_id INT AUTO_INCREMENT PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    action_type ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    record_id INT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    changed_by VARCHAR(100) NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
