-- StockMate (Inventory & Order Management System)
-- Sample Seed Data for MySQL 8.0+
-- Run database/schema.sql before running this script.

USE stockmate;

-- Sample Products (12 items across 5 categories; 5 items are low-stock with stock_qty < 10)
INSERT INTO products (name, sku, category, price, stock_qty, created_at) VALUES
  ('Mechanical Gaming Keyboard', 'KB-MEC-101', 'Peripherals', 89.99, 24, '2026-10-01 09:15:00'),
  ('Wireless Ergonomic Mouse', 'MS-ERG-204', 'Peripherals', 49.50, 7, '2026-10-02 11:30:00'),
  ('27-inch 4K IPS Monitor', 'MN-4K-301', 'Monitors', 329.00, 5, '2026-10-03 14:20:00'),
  ('USB-C 10-in-1 Docking Station', 'AC-DOC-410', 'Accessories', 74.95, 18, '2026-10-04 10:05:00'),
  ('NVMe M.2 SSD 1TB', 'ST-NVM-512', 'Storage', 109.99, 42, '2026-10-05 16:45:00'),
  ('External Portable SSD 2TB', 'ST-EXT-520', 'Storage', 169.00, 3, '2026-10-06 08:50:00'),
  ('Wi-Fi 6E Mesh Router', 'NW-RTR-601', 'Networking', 199.99, 12, '2026-10-07 13:10:00'),
  ('Cat8 Ethernet Cable 15ft', 'NW-CBL-615', 'Networking', 19.99, 64, '2026-10-08 09:40:00'),
  ('Noise-Cancelling Headset', 'AC-HDS-422', 'Accessories', 129.50, 8, '2026-10-09 15:00:00'),
  ('1080p Autofocus Webcam', 'PR-CAM-230', 'Peripherals', 64.99, 2, '2026-10-10 12:25:00'),
  ('34-inch Ultrawide Curved Monitor', 'MN-UW-340', 'Monitors', 479.00, 14, '2026-10-11 10:15:00'),
  ('Laptop Aluminum Cooling Stand', 'AC-STD-450', 'Accessories', 39.99, 31, '2026-10-12 17:05:00');

-- Sample Orders (total_amount matches exact SUM(quantity * unit_price) of order_items)
INSERT INTO orders (customer_name, total_amount, status, created_at) VALUES
  ('Alex Rivera', 229.48, 'SHIPPED', '2026-10-15 10:30:00'),
  ('Priya Nair', 658.00, 'PLACED', '2026-10-18 14:15:00'),
  ('Jordan Chen', 204.93, 'SHIPPED', '2026-10-20 09:45:00'),
  ('Samira Patel', 144.97, 'CANCELLED', '2026-10-21 16:20:00'),
  ('Liam O''Connor', 529.48, 'PLACED', '2026-10-22 11:05:00');

-- Sample Order Items
INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
  -- Order 1: Alex Rivera (2 x 89.99 + 1 x 49.50 = 229.48)
  (1, 1, 2, 89.99),
  (1, 2, 1, 49.50),
  -- Order 2: Priya Nair (2 x 329.00 = 658.00)
  (2, 3, 2, 329.00),
  -- Order 3: Jordan Chen (1 x 109.99 + 1 x 74.95 + 1 x 19.99 = 204.93)
  (3, 5, 1, 109.99),
  (3, 4, 1, 74.95),
  (3, 8, 1, 19.99),
  -- Order 4: Samira Patel (1 x 64.99 + 2 x 39.99 = 144.97)
  (4, 10, 1, 64.99),
  (4, 12, 2, 39.99),
  -- Order 5: Liam O'Connor (2 x 199.99 + 1 x 129.50 = 529.48)
  (5, 7, 2, 199.99),
  (5, 9, 1, 129.50);
