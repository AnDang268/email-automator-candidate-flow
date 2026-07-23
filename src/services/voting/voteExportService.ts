import { VoteScoringService } from "./voteScoringService";
import { VoteActService } from "./voteActService";

export class VoteExportService {
  /**
   * Export voting results to CSV
   */
  static async exportResultsToCSV(
    contestName: string = "Voting_Results",
  ): Promise<void> {
    try {
      // Get detailed leaderboard data
      const leaderboard = await VoteScoringService.getDetailedLeaderboard();
      const stats = await VoteScoringService.getScoringStats();

      if (!leaderboard || leaderboard.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Create CSV content
      const headers = [
        "Xếp hạng",
        "Tên tiết mục",
        "Mô tả",
        "Điểm trung bình",
        "Số giám khảo đã chấm",
        "Điểm chi tiết từng giám khảo",
      ];

      const rows = leaderboard.map((act, index) => {
        const judgeScores =
          act.scores
            ?.map((score) => `${score.judge_name}: ${score.score.toFixed(1)}`)
            .join("; ") || "";

        return [
          (index + 1).toString(),
          `"${act.act_name}"`,
          `"${act.act_description || ""}"`,
          act.average_score.toFixed(2),
          act.judge_count.toString(),
          `"${judgeScores}"`,
        ];
      });

      // Add summary row
      const summaryRows = [
        [],
        ["=== THỐNG KÊ TỔNG QUAN ==="],
        [`Tổng số tiết mục: ${stats?.total_acts || 0}`],
        [`Tổng số giám khảo: ${stats?.total_judges || 0}`],
        [`Tổng số điểm đã chấm: ${stats?.total_scores || 0}`],
        [`Tỉ lệ hoàn thành: ${stats?.completion_rate || 0}%`],
        [`Điểm cao nhất: ${leaderboard[0]?.average_score.toFixed(2) || "0"}`],
        [
          `Điểm thấp nhất: ${leaderboard[leaderboard.length - 1]?.average_score.toFixed(2) || "0"}`,
        ],
        [`Xuất lúc: ${new Date().toLocaleString("vi-VN")}`],
      ];

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.join(",")),
        ...summaryRows.map((row) => row.join(",")),
      ].join("\n");

      // Add BOM for UTF-8 encoding
      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      // Download file
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${contestName}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("CSV export error:", error);
      throw error;
    }
  }

  /**
   * Export detailed judge scoring to Excel-like CSV
   */
  static async exportDetailedScoringToCSV(
    contestName: string = "Detailed_Scoring",
  ): Promise<void> {
    try {
      const leaderboard = await VoteScoringService.getDetailedLeaderboard();

      if (!leaderboard || leaderboard.length === 0) {
        throw new Error("Không có dữ liệu chi tiết để xuất");
      }

      // Create detailed scoring matrix
      const allJudgeNames = Array.from(
        new Set(
          leaderboard.flatMap(
            (act) => act.scores?.map((s) => s.judge_name) || [],
          ),
        ),
      );

      const headers = [
        "Tiết mục",
        "Mô tả",
        ...allJudgeNames,
        "Điểm trung bình",
        "Số giám khảo",
      ];

      const rows = leaderboard.map((act) => {
        const row = [`"${act.act_name}"`, `"${act.act_description || ""}"`];

        // Add score for each judge
        allJudgeNames.forEach((judgeName) => {
          const judgeScore = act.scores?.find(
            (s) => s.judge_name === judgeName,
          );
          row.push(judgeScore ? judgeScore.score.toFixed(1) : "—");
        });

        // Add summary columns
        row.push(act.average_score.toFixed(2));
        row.push(act.judge_count.toString());

        return row;
      });

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.join(",")),
      ].join("\n");

      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${contestName}_Chi_Tiet_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Detailed CSV export error:", error);
      throw error;
    }
  }

  /**
   * Export judge progress report
   */
  static async exportJudgeProgressToCSV(
    contestName: string = "Judge_Progress",
  ): Promise<void> {
    try {
      const progress = await VoteScoringService.getJudgeScoringProgress();

      if (!progress || progress.length === 0) {
        throw new Error("Không có dữ liệu tiến độ để xuất");
      }

      const headers = [
        "Tên giám khảo",
        "Đã chấm (tiết mục)",
        "Tổng số tiết mục",
        "Tỉ lệ hoàn thành (%)",
        "Lần cuối chấm điểm",
      ];

      const rows = progress.map((judge) => [
        `"${judge.judge_name}"`,
        judge.scored_acts.toString(),
        judge.total_acts.toString(),
        judge.completion_percentage.toFixed(1),
        judge.last_scored_at
          ? new Date(judge.last_scored_at).toLocaleString("vi-VN")
          : "Chưa chấm",
      ]);

      // Add summary statistics
      const completedCount = progress.filter(
        (j) => j.completion_percentage === 100,
      ).length;
      const averageProgress =
        progress.reduce((sum, j) => sum + j.completion_percentage, 0) /
        progress.length;

      const summaryRows = [
        [],
        ["=== THỐNG KÊ TIẾN ĐỘ ==="],
        [`Tổng số giám khảo: ${progress.length}`],
        [`Hoàn thành 100%: ${completedCount}`],
        [`Tiến độ trung bình: ${averageProgress.toFixed(1)}%`],
        [`Báo cáo tạo lúc: ${new Date().toLocaleString("vi-VN")}`],
      ];

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.join(",")),
        ...summaryRows.map((row) => row.join(",")),
      ].join("\n");

      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${contestName}_Tien_Do_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Judge progress export error:", error);
      throw error;
    }
  }

  /**
   * Export comprehensive report with all data
   */
  static async exportComprehensiveReport(
    contestName: string = "Comprehensive_Report",
  ): Promise<void> {
    try {
      const [leaderboard, stats, progress] = await Promise.all([
        VoteScoringService.getDetailedLeaderboard(),
        VoteScoringService.getScoringStats(),
        VoteScoringService.getJudgeScoringProgress(),
      ]);

      if (!leaderboard || !stats || !progress) {
        throw new Error("Không thể tải đầy đủ dữ liệu báo cáo");
      }

      // Build comprehensive report
      const sections = [];

      // 1. Contest Overview
      sections.push("=== THÔNG TIN CUỘC THI ===");
      sections.push(`Tên cuộc thi:,${contestName}`);
      sections.push(`Báo cáo tạo lúc:,${new Date().toLocaleString("vi-VN")}`);
      sections.push(`Tổng tiết mục:,${stats.total_acts}`);
      sections.push(`Tổng giám khảo:,${stats.total_judges}`);
      sections.push(`Tổng điểm đã chấm:,${stats.total_scores}`);
      sections.push(`Tỉ lệ hoàn thành:,${stats.completion_rate}%`);
      sections.push("");

      // 2. Rankings
      sections.push("=== BẢNG XẾP HẠNG ===");
      sections.push("Xếp hạng,Tiết mục,Điểm trung bình,Số giám khảo");
      leaderboard.forEach((act, index) => {
        sections.push(
          `${index + 1},"${act.act_name}",${act.average_score.toFixed(2)},${act.judge_count}`,
        );
      });
      sections.push("");

      // 3. Judge Progress
      sections.push("=== TIẾN ĐỘ GIÁM KHẢO ===");
      sections.push("Giám khảo,Tiến độ (%),Đã chấm,Tổng số");
      progress.forEach((judge) => {
        sections.push(
          `"${judge.judge_name}",${judge.completion_percentage.toFixed(1)},${judge.scored_acts},${judge.total_acts}`,
        );
      });
      sections.push("");

      // 4. Statistical Analysis
      if (leaderboard.length > 0) {
        const scores = leaderboard.map((act) => act.average_score);
        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);
        const avgScore =
          scores.reduce((sum, score) => sum + score, 0) / scores.length;
        const completedJudges = progress.filter(
          (j) => j.completion_percentage === 100,
        ).length;

        sections.push("=== PHÂN TÍCH THỐNG KÊ ===");
        sections.push(`Điểm cao nhất:,${maxScore.toFixed(2)}`);
        sections.push(`Điểm thấp nhất:,${minScore.toFixed(2)}`);
        sections.push(`Điểm trung bình:,${avgScore.toFixed(2)}`);
        sections.push(
          `Giám khảo hoàn thành:,${completedJudges}/${progress.length}`,
        );
        sections.push(
          `Tỉ lệ giám khảo hoàn thành:,${((completedJudges / progress.length) * 100).toFixed(1)}%`,
        );
      }

      const csvContent = sections.join("\n");
      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${contestName}_Bao_Cao_Tong_Hop_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Comprehensive report export error:", error);
      throw error;
    }
  }

  /**
   * Export results to JSON format (for developers/API)
   */
  static async exportResultsToJSON(
    contestName: string = "voting_results",
  ): Promise<void> {
    try {
      const [leaderboard, stats, progress] = await Promise.all([
        VoteScoringService.getDetailedLeaderboard(),
        VoteScoringService.getScoringStats(),
        VoteScoringService.getJudgeScoringProgress(),
      ]);

      const exportData = {
        contest_name: contestName,
        export_timestamp: new Date().toISOString(),
        export_date_vn: new Date().toLocaleString("vi-VN"),
        statistics: stats,
        leaderboard: leaderboard,
        judge_progress: progress,
        metadata: {
          total_acts: leaderboard?.length || 0,
          total_judges: progress?.length || 0,
          export_version: "1.0",
        },
      };

      const jsonContent = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonContent], {
        type: "application/json;charset=utf-8;",
      });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${contestName}_${new Date().toISOString().slice(0, 10)}.json`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("JSON export error:", error);
      throw error;
    }
  }
}
