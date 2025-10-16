/**
 * Fix Departments Data Utility
 * Creates departments table and inserts data to match company_contacts
 */

import { supabase } from '@/integrations/supabase/client';

export async function fixDepartmentsData() {
  console.log('🔧 Starting departments data fix...');

  try {
    // Department data matching company_contacts
    const departmentsData = [
      { id: 1, name: 'Phòng Công nghệ thông tin', code: 'IT', is_active: true, sort_order: 1 },
      { id: 2, name: 'Phòng Nhân sự', code: 'HR', is_active: true, sort_order: 2 },
      { id: 3, name: 'Phòng Kinh doanh', code: 'SALES', is_active: true, sort_order: 3 },
      { id: 4, name: 'Phòng Marketing', code: 'MARKETING', is_active: true, sort_order: 4 },
      { id: 5, name: 'Phòng Tài chính', code: 'FINANCE', is_active: true, sort_order: 5 },
      { id: 6, name: 'Phòng Vận hành', code: 'OPERATIONS', is_active: true, sort_order: 6 },
      { id: 7, name: 'Kho', code: 'WAREHOUSE', is_active: true, sort_order: 7 },
      { id: 8, name: 'BOD', code: 'BOD', is_active: true, sort_order: 0 }
    ];

    console.log('📝 Inserting department data...');

    // Try to upsert departments one by one
    let successCount = 0;
    let errorCount = 0;

    for (const dept of departmentsData) {
      try {
        const { error } = await supabase
          .from('departments')
          .upsert(dept, { onConflict: 'id' });

        if (error) {
          console.warn(`⚠️ Warning for department ${dept.name}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Department ${dept.name} created/updated`);
          successCount++;
        }
      } catch (e) {
        console.warn(`⚠️ Exception for department ${dept.name}:`, e);
        errorCount++;
      }
    }

    console.log(`✅ Departments fix completed: ${successCount} success, ${errorCount} errors`);

    // Verify departments exist
    const { data: verifyData, error: verifyError } = await supabase
      .from('departments')
      .select('id, name, is_active')
      .eq('is_active', true)
      .order('sort_order');

    if (verifyError) {
      console.error('❌ Error verifying departments:', verifyError);
      return { success: false, error: verifyError.message };
    }

    console.log('🔍 Current departments in database:', verifyData);

    return {
      success: true,
      inserted: successCount,
      errors: errorCount,
      departments: verifyData || []
    };

  } catch (error) {
    console.error('❌ Error in departments fix:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function verifyDepartmentsData() {
  console.log('🔍 Verifying departments data...');

  try {
    // Check departments table
    const { data: departments, error: deptError } = await supabase
      .from('departments')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');

    if (deptError) {
      console.error('❌ Error reading departments:', deptError);
      return { success: false, error: deptError.message };
    }

    // Check company_contacts to see what department_ids are used
    const { data: contacts, error: contactError } = await supabase
      .from('company_contacts')
      .select('department_id, full_name')
      .eq('is_active', true);

    if (contactError) {
      console.error('❌ Error reading company_contacts:', contactError);
      return { success: false, error: contactError.message };
    }

    const usedDepartmentIds = [...new Set(contacts?.map(c => c.department_id).filter(Boolean))];
    const availableDepartmentIds = departments?.map(d => d.id) || [];

    console.log('📊 Department verification:');
    console.log('- Departments in database:', availableDepartmentIds);
    console.log('- Department IDs used by contacts:', usedDepartmentIds);
    console.log('- Missing departments:', usedDepartmentIds.filter(id => !availableDepartmentIds.includes(id)));

    return {
      success: true,
      departments: departments || [],
      contacts: contacts || [],
      usedDepartmentIds,
      availableDepartmentIds,
      missingDepartments: usedDepartmentIds.filter(id => !availableDepartmentIds.includes(id))
    };

  } catch (error) {
    console.error('❌ Error verifying departments:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}