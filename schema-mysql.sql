-- ==============================================================
-- PS046: VoltGrid Infrastructure Platform Database Schema (MySQL)
-- Student: Kunduru Hari Karthik (ID: 2400090051)
-- ==============================================================

CREATE DATABASE IF NOT EXISTS voltgrid_db;
USE voltgrid_db;

-- 1. Users Table
DROP TABLE IF EXISTS users;
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    phone VARCHAR(50)
);

-- Seed Initial Users (Passwords encoded with BCrypt)
-- admin123 -> $2a$10$w8gW1j0Oq6oGq0gQ8l9zU.eH8p7w.gY.Oq9v1b9w8gW1j0Oq6oGq
INSERT INTO users (id, name, email, password, role, phone) VALUES
(1, 'VoltGrid Administrator', 'admin@voltgrid.com', '$2a$10$7vF9V1Ue/zT2sB7v7L.3.O5M0z3C2F4sH8.g9y9l9e7s9z2e7s9z2', 'ROLE_ADMIN', '+91 9876543210'),
(2, 'Kunduru Hari Karthik', 'karthik@voltgrid.com', '$2a$10$7vF9V1Ue/zT2sB7v7L.3.O5M0z3C2F4sH8.g9y9l9e7s9z2e7s9z2', 'ROLE_CUSTOMER', '+91 9123456780');

-- 2. Stations Table
DROP TABLE IF EXISTS stations;
CREATE TABLE stations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    address TEXT,
    charger_type VARCHAR(100) NOT NULL,
    total_slots INT NOT NULL,
    available_slots INT NOT NULL,
    price_per_kwh DOUBLE NOT NULL,
    max_power_capacity_kw DOUBLE NOT NULL,
    status VARCHAR(50) NOT NULL,
    operational_hours VARCHAR(100)
);

INSERT INTO stations (id, name, location, address, charger_type, total_slots, available_slots, price_per_kwh, max_power_capacity_kw, status, operational_hours) VALUES
(1, 'VoltGrid SuperCharge Hub - Hitec City', 'Hyderabad', 'Plot 14, Cyber Towers Road, Hitec City, Hyderabad', 'FAST_DC_150KW', 8, 8, 18.0, 150.0, 'ACTIVE', '24/7'),
(2, 'VoltGrid Tech Park Station - Gachibowli', 'Hyderabad', 'Financial District, Near WaveRock, Gachibowli, Hyderabad', 'ULTRA_FAST_240KW', 6, 6, 20.0, 240.0, 'ACTIVE', '24/7'),
(3, 'VoltGrid Highway Station - NH16', 'Vijayawada', 'NH16 Bypass, Benz Circle corridor, Vijayawada', 'FAST_DC_50KW', 4, 4, 16.5, 100.0, 'ACTIVE', '24/7'),
(4, 'VoltGrid Campus EcoCharge - K L University', 'Vaddeswaram', 'K L University Green Campus, Vaddeswaram, Guntur', 'AC_LEVEL_2_22KW', 10, 10, 14.0, 80.0, 'ACTIVE', '06:00 - 23:00');

-- 3. Charging Sessions Table
DROP TABLE IF EXISTS charging_sessions;
CREATE TABLE charging_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    user_name VARCHAR(255),
    station_id BIGINT NOT NULL,
    station_name VARCHAR(255),
    slot_number INT,
    vehicle_type VARCHAR(100) NOT NULL,
    vehicle_number VARCHAR(100),
    requested_power_kw DOUBLE NOT NULL,
    allocated_power_kw DOUBLE DEFAULT 0.0,
    energy_consumed_kwh DOUBLE DEFAULT 0.0,
    price_per_kwh DOUBLE,
    status VARCHAR(50) NOT NULL,
    overload_status VARCHAR(50),
    start_time DATETIME,
    end_time DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bills Table
DROP TABLE IF EXISTS bills;
CREATE TABLE bills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    user_name VARCHAR(255),
    station_id BIGINT NOT NULL,
    station_name VARCHAR(255),
    invoice_number VARCHAR(100) NOT NULL UNIQUE,
    energy_consumed_kwh DOUBLE NOT NULL,
    rate_per_kwh DOUBLE NOT NULL,
    base_amount DOUBLE NOT NULL,
    tax_amount DOUBLE NOT NULL,
    total_amount DOUBLE NOT NULL,
    payment_status VARCHAR(50) NOT NULL,
    payment_method VARCHAR(50),
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    paid_at DATETIME
);
