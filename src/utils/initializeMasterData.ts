import { supabase } from "@/integrations/supabase/client";

export interface InitializationResult {
  success: boolean;
  message: string;
  details?: unknown;
}

export class MasterDataInitializer {
  static async initializeGenderOptions(): Promise<InitializationResult> {
    try {
      // First, try to create the table if it doesn't exist
      const { error: createTableError } = await supabase.rpc(
        "create_gender_options_table",
      );

      // If RPC doesn't exist, try to create the table using raw SQL
      if (createTableError) {
        console.warn(
          "RPC for creating gender_options table failed, trying direct insert:",
          createTableError,
        );
      }

      // Insert default gender options
      const defaultGenderOptions = [
        { code: "male", label: "Nam", is_active: true, sort_order: 1 },
        { code: "female", label: "Nữ", is_active: true, sort_order: 2 },
        { code: "other", label: "Khác", is_active: true, sort_order: 3 },
      ];

      // Try to insert data - this will fail if table doesn't exist
      const { error: insertError } = await supabase
        .from("gender_options")
        .upsert(defaultGenderOptions, {
          onConflict: "code",
          ignoreDuplicates: true,
        });

      if (insertError) {
        // If table doesn't exist (error code 42P01), create it using a simpler approach
        if (insertError.code === "42P01") {
          return {
            success: false,
            message:
              "Bảng gender_options chưa được tạo. Vui lòng chạy migration database.",
            details: insertError,
          };
        }
        throw insertError;
      }

      return {
        success: true,
        message: "Đã khởi tạo tùy chọn giới tính thành công",
      };
    } catch (error) {
      console.error("Error initializing gender options:", error);
      return {
        success: false,
        message: "Không thể khởi tạo tùy chọn giới tính",
        details: error,
      };
    }
  }

  static async initializeLocationOptions(): Promise<InitializationResult> {
    try {
      // Try to create the table if it doesn't exist
      const { error: createTableError } = await supabase.rpc(
        "create_location_options_table",
      );

      if (createTableError) {
        console.warn(
          "RPC for creating location_options table failed, trying direct insert:",
          createTableError,
        );
      }

      // Insert default location options
      const defaultLocationOptions = [
        { code: "hanoi", label: "Hà Nội", is_active: true, sort_order: 1 },
        { code: "hcm", label: "Hồ Chí Minh", is_active: true, sort_order: 2 },
        { code: "danang", label: "Đà Nẵng", is_active: true, sort_order: 3 },
        {
          code: "haiphong",
          label: "Hải Phòng",
          is_active: true,
          sort_order: 4,
        },
        { code: "cantho", label: "Cần Thơ", is_active: true, sort_order: 5 },
        { code: "other", label: "Khác", is_active: true, sort_order: 99 },
      ];

      const { error: insertError } = await supabase
        .from("location_options")
        .upsert(defaultLocationOptions, {
          onConflict: "code",
          ignoreDuplicates: true,
        });

      if (insertError) {
        if (insertError.code === "42P01") {
          return {
            success: false,
            message:
              "Bảng location_options chưa được tạo. Vui lòng chạy migration database.",
            details: insertError,
          };
        }
        throw insertError;
      }

      return {
        success: true,
        message: "Đã khởi tạo tùy chọn địa điểm thành công",
      };
    } catch (error) {
      console.error("Error initializing location options:", error);
      return {
        success: false,
        message: "Không thể khởi tạo tùy chọn địa điểm",
        details: error,
      };
    }
  }

  static async initializeAllMasterData(): Promise<InitializationResult> {
    try {
      const results = await Promise.all([
        this.initializeGenderOptions(),
        this.initializeLocationOptions(),
      ]);

      const failures = results.filter((r) => !r.success);

      if (failures.length === 0) {
        return {
          success: true,
          message: "Đã khởi tạo tất cả dữ liệu danh mục thành công",
        };
      } else if (failures.length === results.length) {
        return {
          success: false,
          message:
            "Không thể khởi tạo dữ liệu danh mục. Vui lòng kiểm tra cấu hình database.",
          details: failures,
        };
      } else {
        return {
          success: true,
          message: `Khởi tạo thành công ${results.length - failures.length}/${results.length} bảng dữ liệu`,
          details: { failures },
        };
      }
    } catch (error) {
      console.error("Error initializing master data:", error);
      return {
        success: false,
        message: "Lỗi không xác định khi khởi tạo dữ liệu danh mục",
        details: error,
      };
    }
  }

  // Check if tables exist and have data
  static async checkMasterDataStatus(): Promise<{
    genderOptions: { exists: boolean; count: number; error?: Error | unknown };
    locationOptions: {
      exists: boolean;
      count: number;
      error?: Error | unknown;
    };
  }> {
    const checkTable = async (tableName: string) => {
      try {
        const { data, error, count } = await supabase
          .from(tableName)
          .select("*", { count: "exact", head: true });

        if (error) {
          return { exists: false, count: 0, error };
        }

        return { exists: true, count: count || 0 };
      } catch (error) {
        return { exists: false, count: 0, error };
      }
    };

    const [genderOptions, locationOptions] = await Promise.all([
      checkTable("gender_options"),
      checkTable("location_options"),
    ]);

    return { genderOptions, locationOptions };
  }
}
