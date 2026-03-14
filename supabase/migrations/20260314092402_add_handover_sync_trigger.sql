-- Trigger to sync asset_handover status and signature to user_resources
-- This ensures that when a digital signature is collected, the resource record is updated.

CREATE OR REPLACE FUNCTION sync_handover_to_resources()
RETURNS TRIGGER AS $$
DECLARE
    resource_item jsonb;
    resource_id uuid;
BEGIN
    -- Only trigger when moving from PENDING to SIGNED
    IF NEW.status = 'SIGNED' AND (OLD.status = 'PENDING' OR OLD.status IS NULL) THEN
        
        -- Logic: The 'resources' column contains an array of snapshots. 
        -- If we added an 'id' field to these snapshots, we use it to update the original rows.
        
        -- Handle both nested object and direct array formats
        -- Format 1: { "resources": [...] }
        -- Format 2: [...]
        
        IF (NEW.resources ? 'resources') THEN
            FOR resource_item IN SELECT * FROM jsonb_array_elements(NEW.resources->'resources')
            LOOP
                resource_id := (resource_item->>'id')::uuid;
                IF resource_id IS NOT NULL THEN
                    UPDATE user_resources
                    SET 
                        handover_status = 'COMPLETED',
                        notes = COALESCE(notes, '') || '\n[' || TO_CHAR(NEW.signed_at, 'YYYY-MM-DD') || '] Đã ký nhận bàn giao.'
                    WHERE id = resource_id;
                END IF;
            END LOOP;
        ELSEIF jsonb_typeof(NEW.resources) = 'array' THEN
            FOR resource_item IN SELECT * FROM jsonb_array_elements(NEW.resources)
            LOOP
                resource_id := (resource_item->>'id')::uuid;
                IF resource_id IS NOT NULL THEN
                    UPDATE user_resources
                    SET 
                        handover_status = 'COMPLETED',
                        notes = COALESCE(notes, '') || '\n[' || TO_CHAR(NEW.signed_at, 'YYYY-MM-DD') || '] Đã ký nhận bàn giao.'
                    WHERE id = resource_id;
                END IF;
            END LOOP;
        END IF;

    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_sync_handover_to_resources ON asset_handovers;

CREATE TRIGGER trigger_sync_handover_to_resources
    AFTER UPDATE ON asset_handovers
    FOR EACH ROW
    EXECUTE FUNCTION sync_handover_to_resources();
