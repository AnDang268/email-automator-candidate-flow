/**
 * Fix Interviewers Data Utility
 * Creates sample company_contacts with can_be_interviewer = true to fix dropdown
 */

import { supabase } from '@/integrations/supabase/client';

export async function fixInterviewersData() {
  console.log('🔧 Starting interviewers data fix...');

  try {
    // Sample interviewers data for company_contacts table
    const interviewersData = [
      {
        id: 'int-001',
        employee_code: 'EMP001',
        full_name: 'Nguyễn Văn An',
        position_title: 'Senior Developer',
        email: 'an.nguyen@kienthanhtin.com',
        phone: '0901234567',
        department_id: 1, // IT Department
        can_be_hr_contact: false,
        can_be_interviewer: true,
        can_send_emails: true,
        is_active: true,
        sort_order: 1
      },
      {
        id: 'int-002',
        employee_code: 'EMP002',
        full_name: 'Trần Thị Bảo',
        position_title: 'HR Manager',
        email: 'bao.tran@kienthanhtin.com',
        phone: '0901234568',
        department_id: 2, // HR Department
        can_be_hr_contact: true,
        can_be_interviewer: true,
        can_send_emails: true,
        is_active: true,
        sort_order: 2
      },
      {
        id: 'int-003',
        employee_code: 'EMP003',
        full_name: 'Lê Minh Cường',
        position_title: 'Team Lead',
        email: 'cuong.le@kienthanhtin.com',
        phone: '0901234569',
        department_id: 1, // IT Department
        can_be_hr_contact: false,
        can_be_interviewer: true,
        can_send_emails: false,
        is_active: true,
        sort_order: 3
      },
      {
        id: 'int-004',
        employee_code: 'EMP004',
        full_name: 'Phạm Thu Hà',
        position_title: 'Sales Manager',
        email: 'ha.pham@kienthanhtin.com',
        phone: '0901234570',
        department_id: 3, // Sales Department
        can_be_hr_contact: false,
        can_be_interviewer: true,
        can_send_emails: true,
        is_active: true,
        sort_order: 4
      },
      {
        id: 'int-005',
        employee_code: 'EMP005',
        full_name: 'Hoàng Đức Minh',
        position_title: 'Marketing Director',
        email: 'minh.hoang@kienthanhtin.com',
        phone: '0901234571',
        department_id: 4, // Marketing Department
        can_be_hr_contact: false,
        can_be_interviewer: true,
        can_send_emails: true,
        is_active: true,
        sort_order: 5
      }
    ];

    console.log('📝 Inserting company_contacts interviewer data...');

    // Try to upsert company_contacts one by one
    let successCount = 0;
    let errorCount = 0;

    for (const contact of interviewersData) {
      try {
        const { error } = await supabase
          .from('company_contacts')
          .upsert(contact, { onConflict: 'id' });

        if (error) {
          console.warn(`⚠️ Warning for contact ${contact.full_name}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Contact ${contact.full_name} created/updated`);
          successCount++;
        }
      } catch (e) {
        console.warn(`⚠️ Exception for contact ${contact.full_name}:`, e);
        errorCount++;
      }
    }

    console.log(`✅ Company contacts fix completed: ${successCount} success, ${errorCount} errors`);

    // Verify interviewers exist
    const { data: verifyData, error: verifyError } = await supabase
      .from('company_contacts')
      .select('id, full_name, position_title, department_id, can_be_interviewer, is_active')
      .eq('can_be_interviewer', true)
      .eq('is_active', true)
      .order('sort_order');

    if (verifyError) {
      console.error('❌ Error verifying interviewers:', verifyError);
      return { success: false, error: verifyError.message };
    }

    console.log('🔍 Current interviewers in database:', verifyData);

    return {
      success: true,
      inserted: successCount,
      errors: errorCount,
      interviewers: verifyData || []
    };

  } catch (error) {
    console.error('❌ Error in interviewers fix:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function verifyInterviewersData() {
  console.log('🔍 Verifying interviewers data...');

  try {
    // Check company_contacts for interviewers
    const { data: interviewers, error: intError } = await supabase
      .from('company_contacts')
      .select(`
        *,
        departments (
          id,
          code,
          name
        )
      `)
      .eq('can_be_interviewer', true)
      .eq('is_active', true)
      .order('sort_order');

    if (intError) {
      console.error('❌ Error reading interviewers:', intError);
      return { success: false, error: intError.message };
    }

    // Check departments mapping
    const departmentIds = [...new Set(interviewers?.map(i => i.department_id).filter(Boolean))];

    console.log('📊 Interviewers verification:');
    console.log('- Interviewers count:', interviewers?.length || 0);
    console.log('- Department IDs used:', departmentIds);
    console.log('- Interviewers per department:',
      departmentIds.map(deptId => ({
        deptId,
        count: interviewers?.filter(i => i.department_id === deptId).length || 0
      }))
    );

    return {
      success: true,
      interviewers: interviewers || [],
      departmentIds,
      summary: {
        total: interviewers?.length || 0,
        byDepartment: departmentIds.map(deptId => ({
          deptId,
          count: interviewers?.filter(i => i.department_id === deptId).length || 0
        }))
      }
    };

  } catch (error) {
    console.error('❌ Error verifying interviewers:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}