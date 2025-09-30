-- Drop old incomplete tables
DROP TABLE IF EXISTS contracts CASCADE;
DROP TABLE IF EXISTS basic_assets CASCADE;
DROP TABLE IF EXISTS user_resources CASCADE;
DROP TABLE IF EXISTS network_devices CASCADE;

-- Drop related functions
DROP FUNCTION IF EXISTS calculate_contract_days_until_expiry() CASCADE;
DROP FUNCTION IF EXISTS update_contracts_updated_at() CASCADE;
DROP FUNCTION IF EXISTS calculate_warranty_days() CASCADE;
DROP FUNCTION IF EXISTS update_basic_assets_updated_at() CASCADE;
DROP FUNCTION IF EXISTS calculate_resource_days_until_expiry() CASCADE;
DROP FUNCTION IF EXISTS update_user_resources_updated_at() CASCADE;
DROP FUNCTION IF EXISTS update_network_devices_updated_at() CASCADE;