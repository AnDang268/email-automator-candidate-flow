-- Drop redundant dim_warehouses table
-- Warehouse data is now synced from MISA into the existing inventory_warehouses table
-- Columns used: code (StockCode), name (StockName), address (Address), is_active (!Inactive)
DROP TABLE IF EXISTS dim_warehouses;
