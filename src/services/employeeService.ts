
import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import type { ServiceResult } from './core/interfaces';

export interface Employee {
  id: string;
  employee_code?: string;
  full_name: string;
  email?: string;
  phone?: string;
  position?: string;
  department?: string;
  team?: string;
  employment_status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  is_system_user: boolean;
  signature_url?: string;
  created_at: string;
  updated_at: string;
}

export class EmployeeService extends BaseService {
  private static instance: EmployeeService;
  private readonly STORAGE_BUCKET = 'company-documents'; // Reusing existing bucket or use 'signatures' if available

  constructor() {
    super('EmployeeService');
  }

  static getInstance(): EmployeeService {
    if (!EmployeeService.instance) {
      EmployeeService.instance = new EmployeeService();
    }
    return EmployeeService.instance;
  }

  async getAllEmployees(): Promise<ServiceResult<Employee[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('employees')
          .select('*')
          .order('full_name', { ascending: true });

        if (error) throw error;
        return data as Employee[];
      },
      'getAllEmployees'
    );
  }

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<ServiceResult<Employee>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('employees')
          .update({
            ...updates,
            updated_at: new Date().toISOString()
          })
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data as Employee;
      },
      'updateEmployee',
      { id }
    );
  }

  async uploadSignature(file: File, employeeId: string): Promise<ServiceResult<{ url: string; path: string }>> {
    return this.execute(
      async () => {
        const timestamp = Date.now();
        const extension = file.name.split('.').pop();
        const fileName = `signatures/${employeeId}_${timestamp}.${extension}`;

        const { error } = await supabase.storage
          .from(this.STORAGE_BUCKET)
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: true
          });

        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage
          .from(this.STORAGE_BUCKET)
          .getPublicUrl(fileName);

        return {
          url: publicUrl,
          path: fileName
        };
      },
      'uploadSignature',
      { employeeId }
    );
  }
}

export const employeeService = EmployeeService.getInstance();
