-- Multi-Vendor Marketplace PostgreSQL Databases Initialization
-- Each Microservice has its own isolated database (Database-per-Service Pattern)

CREATE DATABASE marketplace_user_db;
CREATE DATABASE marketplace_vendor_db;
CREATE DATABASE marketplace_product_db;
CREATE DATABASE marketplace_cart_db;
CREATE DATABASE marketplace_inventory_db;
CREATE DATABASE marketplace_order_db;
CREATE DATABASE marketplace_payment_db;
CREATE DATABASE marketplace_dispute_db;
CREATE DATABASE marketplace_seetu_db;
