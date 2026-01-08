# Update Maintenance Types (Dynamic Configuration)

I have refactored the system to fetch maintenance types from the database instead of hardcoding them. This allows you to manage these types dynamically in the future and fixes the missing "Warranty" option.

## Step 1: Apply Migration

You need to run the new migration to:
1.  Remove the strict `CHECK` constraint in the database (so new types can be added without errors).
2.  Insert the list of maintenance types (including "Warranty") into the `app_config` table.

**Easy Method:**
1.  Open your terminal.
2.  Run `.\apply_maintenance_types_update.ps1`
3.  Paste the SQL into the [Supabase SQL Editor](https://supabase.com/dashboard/project/_/sql) and run it.

## Step 2: Verification

1.  Refresh your application.
2.  Open the "Lịch sử bảo trì" dialog.
3.  Click "Thêm mới" (Add New).
4.  Check the "Loại hình" (Type) dropdown.
5.  You should now see **"Bảo hành"** as the first option.

## Note
The frontend code has already been updated to fetch these values from `app_config`. If the migration is not run, it will fall back to a default list that also contains "Warranty", but the database insert might fail if the constraint isn't removed. **So running the migration is important.**
