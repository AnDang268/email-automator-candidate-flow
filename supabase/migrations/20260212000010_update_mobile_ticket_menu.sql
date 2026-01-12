-- Update the 'mobile_scanner' permission to point to the new Inventory Ticket page
-- and rename it to "Phiếu kiểm kê"

UPDATE permissions
SET 
    name = 'Inventory Tickets',
    description = 'Quản lý phiếu kiểm kê & Quét QR',
    metadata = jsonb_set(
        jsonb_set(
            jsonb_set(
                 COALESCE(metadata, '{}'::jsonb),
                '{menu_url}', '"/mobile-ticket"'
            ),
            '{ui_label}', '"Phiếu Kiểm Kê"'
        ),
        '{menu_icon}', '"Scan"'
    )
WHERE code = 'mobile_scanner';

-- Also ensure the 'bulk_printing' is named correctly if needed (optional cleanup)
-- ...
