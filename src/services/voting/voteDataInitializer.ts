/**
 * 🎯 VOTE DATA INITIALIZER
 *
 * Service để khởi tạo dữ liệu mẫu cho hệ thống voting
 * Sửa lỗi "no_dates_set" trên Voting Dashboard
 */

import { supabase } from "@/integrations/supabase/client";

export class VoteDataInitializer {
  /**
   * 🚀 INITIALIZE VOTING SYSTEM DATA
   * Tạo dữ liệu mẫu cho voting system
   */
  static async initializeVotingData(): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      console.log("🎯 Initializing voting system data...");

      // Check if data already exists
      const { data: existingData } = await this.checkExistingData();
      if (existingData?.hasData) {
        return {
          success: true,
          message: "Dữ liệu voting đã tồn tại, không cần khởi tạo lại.",
        };
      }

      // Step 1: Insert voting system settings
      await this.insertVotingSettings();

      // Step 2: Insert sample acts
      await this.insertSampleActs();

      // Step 3: Insert sample judges
      await this.insertSampleJudges();

      // Step 4: Insert sample scores (optional)
      await this.insertSampleScores();

      console.log("✅ Voting system data initialized successfully");
      return {
        success: true,
        message: "Dữ liệu voting system đã được khởi tạo thành công!",
      };
    } catch (error) {
      console.error("❌ Failed to initialize voting data:", error);
      return {
        success: false,
        message: `Lỗi khởi tạo: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * 🔍 CHECK EXISTING DATA
   */
  private static async checkExistingData() {
    try {
      const [settingsResult, actsResult, judgesResult] = await Promise.all([
        supabase.from("vote_system_settings").select("id").limit(1),
        supabase.from("vote_acts").select("id").limit(1),
        supabase.from("vote_judges").select("id").limit(1),
      ]);

      const hasData =
        (settingsResult.data?.length || 0) > 0 &&
        (actsResult.data?.length || 0) > 0 &&
        (judgesResult.data?.length || 0) > 0;

      return { data: { hasData }, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }

  /**
   * ⚙️ INSERT VOTING SETTINGS
   */
  private static async insertVotingSettings() {
    console.log("📊 Inserting voting settings...");

    const now = new Date();
    const startDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000); // 2 days from now
    const endDate = new Date(startDate.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days after start
    const scoringDeadline = new Date(
      endDate.getTime() + 2 * 24 * 60 * 60 * 1000,
    ); // 2 days after end

    const settingsData = {
      contest_name: "Cuộc thi tài năng Kiên Thành Tín 2025",
      contest_start_date: startDate.toISOString(),
      contest_end_date: endDate.toISOString(),
      scoring_deadline: scoringDeadline.toISOString(),
      public_results_enabled: true,
      scoring_criteria: {
        technical_skill: 40,
        creativity: 30,
        stage_presence: 30,
      },
    };

    const { error } = await supabase
      .from("vote_system_settings")
      .upsert(settingsData, { onConflict: "id" });

    if (error) throw error;
    console.log("✅ Voting settings inserted");
  }

  /**
   * 🎭 INSERT SAMPLE ACTS
   */
  private static async insertSampleActs() {
    console.log("🎭 Inserting sample acts...");

    const sampleActs = [
      {
        name: "Múa truyền thống",
        description:
          "Tiết mục múa dân gian Việt Nam với trang phục áo dài truyền thống",
        performer: "Đội văn nghệ HR",
        category: "Dance",
        performance_order: 1,
      },
      {
        name: "Ca khúc pop hiện đại",
        description: "Mashup các bài hát pop Việt và quốc tế",
        performer: "Ban nhạc IT",
        category: "Music",
        performance_order: 2,
      },
      {
        name: "Kịch ngắn hài hước",
        description: "Tiểu phẩm về cuộc sống văn phòng",
        performer: "Nhóm diễn viên Sales",
        category: "Drama",
        performance_order: 3,
      },
      {
        name: "Beatbox và rap",
        description: "Freestyle beatbox kết hợp rap về công ty",
        performer: "DJ Marketing",
        category: "Music",
        performance_order: 4,
      },
      {
        name: "Múa hip-hop",
        description: "Vũ điệu hip-hop với beat sôi động",
        performer: "Dance crew Operations",
        category: "Dance",
        performance_order: 5,
      },
    ];

    const { error: actsError } = await supabase
      .from("vote_acts")
      .upsert(sampleActs, {
        onConflict: "name",
        ignoreDuplicates: false,
      });

    if (actsError) {
      console.log(
        "Acts insert error (might be expected if data exists):",
        actsError.message,
      );
      // Continue anyway as this might be expected if data exists
    }

    console.log("✅ Sample acts inserted");
  }

  /**
   * 👥 INSERT SAMPLE JUDGES
   */
  private static async insertSampleJudges() {
    console.log("👥 Inserting sample judges...");

    const sampleJudges = [
      {
        name: "Nguyễn Văn A",
        title: "Giám đốc Nhân sự",
        expertise: "Human Resources, Management",
        email: "nguyen.van.a@company.com",
        is_external: false,
      },
      {
        name: "Trần Thị B",
        title: "Trưởng phòng Marketing",
        expertise: "Marketing, Creative Direction",
        email: "tran.thi.b@company.com",
        is_external: false,
      },
      {
        name: "Lê Văn C",
        title: "Chuyên gia nghệ thuật",
        expertise: "Performing Arts, Music",
        email: "le.van.c@external.com",
        is_external: true,
      },
      {
        name: "Phạm Thị D",
        title: "Giám đốc Kỹ thuật",
        expertise: "Technology, Innovation",
        email: "pham.thi.d@company.com",
        is_external: false,
      },
      {
        name: "Hoàng Văn E",
        title: "MC chuyên nghiệp",
        expertise: "Entertainment, Public Speaking",
        email: "hoang.van.e@external.com",
        is_external: true,
      },
    ];

    const { error: judgesError } = await supabase
      .from("vote_judges")
      .upsert(sampleJudges, {
        onConflict: "email",
        ignoreDuplicates: false,
      });

    if (judgesError) {
      console.log(
        "Judges insert error (might be expected if data exists):",
        judgesError.message,
      );
      // Continue anyway as this might be expected if data exists
    }

    console.log("✅ Sample judges inserted");
  }

  /**
   * 📊 INSERT SAMPLE SCORES
   */
  private static async insertSampleScores() {
    console.log("📊 Inserting sample scores...");

    // Get acts and judges
    const { data: acts } = await supabase
      .from("vote_acts")
      .select("id")
      .order("performance_order")
      .limit(3);

    const { data: judges } = await supabase
      .from("vote_judges")
      .select("id")
      .limit(3);

    if (!acts || !judges) {
      console.warn("No acts or judges found for sample scoring");
      return;
    }

    const sampleScores = [7, 8, 6, 9, 8, 7, 9, 6, 8, 7, 8, 9];
    const comments = [
      "Tiết mục rất ấn tượng với kỹ thuật tốt",
      "Sáng tạo và thu hút khán giả",
      "Cần cải thiện một chút về biểu diễn",
      "Xuất sắc trong từng chi tiết",
      "Biểu diễn tự nhiên và cuốn hút",
    ];

    let scoreIndex = 0;

    for (const act of acts) {
      for (const judge of judges) {
        const technical = sampleScores[scoreIndex % sampleScores.length];
        const creativity = sampleScores[(scoreIndex + 1) % sampleScores.length];
        const stage = sampleScores[(scoreIndex + 2) % sampleScores.length];

        const scoreData = {
          act_id: act.id,
          judge_id: judge.id,
          technical_skill: technical,
          creativity: creativity,
          stage_presence: stage,
          total_score: technical + creativity + stage,
          comments: comments[scoreIndex % comments.length],
        };

        const { error } = await supabase
          .from("vote_scores")
          .upsert(scoreData, { onConflict: "act_id,judge_id" });

        if (error) throw error;
        scoreIndex++;
      }
    }

    console.log("✅ Sample scores inserted");
  }

  /**
   * 🔍 CHECK VOTING DATA STATUS
   */
  static async checkVotingDataStatus(): Promise<{
    hasSettings: boolean;
    actsCount: number;
    judgesCount: number;
    scoresCount: number;
  }> {
    try {
      // Check settings
      const { data: settings } = await supabase
        .from("vote_system_settings")
        .select("id")
        .single();

      // Count acts
      const { count: actsCount } = await supabase
        .from("vote_acts")
        .select("*", { count: "exact", head: true });

      // Count judges
      const { count: judgesCount } = await supabase
        .from("vote_judges")
        .select("*", { count: "exact", head: true });

      // Count scores
      const { count: scoresCount } = await supabase
        .from("vote_scores")
        .select("*", { count: "exact", head: true });

      return {
        hasSettings: !!settings,
        actsCount: actsCount || 0,
        judgesCount: judgesCount || 0,
        scoresCount: scoresCount || 0,
      };
    } catch (error) {
      console.error("Error checking voting data status:", error);
      return {
        hasSettings: false,
        actsCount: 0,
        judgesCount: 0,
        scoresCount: 0,
      };
    }
  }

  /**
   * 🔄 RESET VOTING DATA
   */
  static async resetVotingData(): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      console.log("🔄 Resetting voting data...");

      // Delete in correct order to respect foreign keys
      await supabase
        .from("vote_scores")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase
        .from("vote_acts")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase
        .from("vote_judges")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase
        .from("vote_system_settings")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      console.log("✅ Voting data reset successfully");
      return {
        success: true,
        message: "Dữ liệu voting đã được reset thành công!",
      };
    } catch (error) {
      console.error("❌ Failed to reset voting data:", error);
      return {
        success: false,
        message: `Lỗi reset dữ liệu: ${error.message}`,
      };
    }
  }
}
