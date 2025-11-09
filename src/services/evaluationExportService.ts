/**
 * 📊 Evaluation Export Service
 *
 * Exports evaluation reports to CSV/Excel format with UTF-8 support
 */

interface EvaluationWithCandidate {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string | null;
  candidate_status: string;
  evaluation_stage: 'screening' | 'interview_r1' | 'interview_r2' | 'final_decision';
  evaluation_type: 'accept' | 'reject' | 'hold' | 'forward';
  overall_rating: number;
  technical_rating: number;
  cultural_fit_rating: number;
  communication_rating: number;
  strengths?: string[];
  weaknesses?: string[];
  notes?: string;
  decision_reason: string | null;
  evaluator_name: string;
  evaluator_role: string;
  evaluated_at: string;
  next_interview_date: string | null;
}

const STAGE_LABELS = {
  screening: 'Sàng lọc CV',
  interview_r1: 'Phỏng vấn vòng 1',
  interview_r2: 'Phỏng vấn vòng 2',
  final_decision: 'Quyết định cuối cùng'
};

const TYPE_LABELS = {
  accept: 'Chấp nhận',
  reject: 'Từ chối',
  hold: 'Tạm giữ',
  forward: 'Chuyển tiếp'
};

export class EvaluationExportService {

  /**
   * Export evaluation overview report to CSV
   */
  static exportOverviewToCSV(evaluations: EvaluationWithCandidate[]): void {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Create CSV headers
      const headers = [
        "STT",
        "Họ tên ứng viên",
        "Email",
        "Số điện thoại",
        "Trạng thái",
        "Giai đoạn đánh giá",
        "Kết quả",
        "Điểm tổng thể",
        "Điểm kỹ thuật",
        "Điểm văn hóa",
        "Điểm giao tiếp",
        "Người đánh giá",
        "Vai trò người đánh giá",
        "Ngày đánh giá",
        "Ngày PV tiếp theo",
        "Lý do quyết định"
      ];

      // Create CSV rows
      const rows = evaluations.map((evaluation, index) => {
        return [
          (index + 1).toString(),
          `"${evaluation.candidate_name}"`,
          `"${evaluation.candidate_email}"`,
          `"${evaluation.candidate_phone || ''}"`,
          `"${evaluation.candidate_status}"`,
          `"${STAGE_LABELS[evaluation.evaluation_stage]}"`,
          `"${TYPE_LABELS[evaluation.evaluation_type]}"`,
          evaluation.overall_rating.toString(),
          evaluation.technical_rating.toString(),
          evaluation.cultural_fit_rating.toString(),
          evaluation.communication_rating.toString(),
          `"${evaluation.evaluator_name}"`,
          `"${evaluation.evaluator_role}"`,
          new Date(evaluation.evaluated_at).toLocaleString('vi-VN'),
          evaluation.next_interview_date ? new Date(evaluation.next_interview_date).toLocaleDateString('vi-VN') : '',
          `"${evaluation.decision_reason || ''}"`
        ];
      });

      // Add summary statistics
      const summaryRows = this.generateSummaryStatistics(evaluations);

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.join(",")),
        "",
        ...summaryRows.map(row => row.join(","))
      ].join("\n");

      // Add BOM for UTF-8 encoding (Excel compatibility)
      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

      // Download file
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Bao_Cao_Danh_Gia_Ung_Vien_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("CSV export error:", error);
      throw error;
    }
  }

  /**
   * Export detailed candidate evaluation history to CSV
   */
  static exportCandidateDetailToCSV(
    candidateName: string,
    candidateEmail: string,
    evaluations: EvaluationWithCandidate[]
  ): void {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Create CSV headers - matching UI columns exactly
      const headers = [
        "STT",
        "Giai đoạn",
        "Quyết định",
        "Rating tổng thể",
        "Kỹ thuật",
        "Văn hóa",
        "Giao tiếp",
        "Điểm mạnh",
        "Điểm yếu",
        "Ghi chú",
        "Lý do quyết định",
        "Người đánh giá",
        "Ngày đánh giá",
        "PV tiếp theo"
      ];

      // Create CSV rows
      const rows = evaluations.map((evaluation, index) => {
        return [
          (index + 1).toString(),
          `"${STAGE_LABELS[evaluation.evaluation_stage]}"`,
          `"${TYPE_LABELS[evaluation.evaluation_type]}"`,
          evaluation.overall_rating.toString(),
          evaluation.technical_rating.toString(),
          evaluation.cultural_fit_rating.toString(),
          evaluation.communication_rating.toString(),
          `"${evaluation.strengths && evaluation.strengths.length > 0 ? evaluation.strengths.join('; ') : '-'}"`,
          `"${evaluation.weaknesses && evaluation.weaknesses.length > 0 ? evaluation.weaknesses.join('; ') : '-'}"`,
          `"${evaluation.notes || '-'}"`,
          `"${evaluation.decision_reason || '-'}"`,
          `"${evaluation.evaluator_name} (${evaluation.evaluator_role})"`,
          new Date(evaluation.evaluated_at).toLocaleString('vi-VN'),
          evaluation.next_interview_date ? new Date(evaluation.next_interview_date).toLocaleDateString('vi-VN') : '-'
        ];
      });

      // Add candidate info header
      const candidateInfo = [
        ["=== THÔNG TIN ỨNG VIÊN ==="],
        [`Họ tên:,"${candidateName}"`],
        [`Email:,"${candidateEmail}"`],
        [`Số lần đánh giá:,${evaluations.length}`],
        [""],
        ["=== CHI TIẾT ĐÁNH GIÁ ==="]
      ];

      const csvContent = [
        ...candidateInfo.map(row => row.join(",")),
        headers.join(","),
        ...rows.map(row => row.join(","))
      ].join("\n");

      // Add BOM for UTF-8 encoding
      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

      // Download file
      const link = document.createElement("a");
      const safeName = candidateName.replace(/[^a-zA-Z0-9-_]/g, '_');
      link.href = URL.createObjectURL(blob);
      link.download = `Chi_Tiet_Danh_Gia_${safeName}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Candidate detail CSV export error:", error);
      throw error;
    }
  }

  /**
   * Generate summary statistics for evaluations
   */
  private static generateSummaryStatistics(evaluations: EvaluationWithCandidate[]): string[][] {
    const totalEvaluations = evaluations.length;
    const uniqueCandidates = new Set(evaluations.map(e => e.candidate_id)).size;

    // Count by evaluation type
    const acceptCount = evaluations.filter(e => e.evaluation_type === 'accept').length;
    const rejectCount = evaluations.filter(e => e.evaluation_type === 'reject').length;
    const holdCount = evaluations.filter(e => e.evaluation_type === 'hold').length;
    const forwardCount = evaluations.filter(e => e.evaluation_type === 'forward').length;

    // Count by stage
    const screeningCount = evaluations.filter(e => e.evaluation_stage === 'screening').length;
    const r1Count = evaluations.filter(e => e.evaluation_stage === 'interview_r1').length;
    const r2Count = evaluations.filter(e => e.evaluation_stage === 'interview_r2').length;
    const finalCount = evaluations.filter(e => e.evaluation_stage === 'final_decision').length;

    // Calculate average ratings
    const avgOverall = (evaluations.reduce((sum, e) => sum + e.overall_rating, 0) / totalEvaluations).toFixed(2);
    const avgTechnical = (evaluations.reduce((sum, e) => sum + e.technical_rating, 0) / totalEvaluations).toFixed(2);
    const avgCulture = (evaluations.reduce((sum, e) => sum + e.cultural_fit_rating, 0) / totalEvaluations).toFixed(2);
    const avgCommunication = (evaluations.reduce((sum, e) => sum + e.communication_rating, 0) / totalEvaluations).toFixed(2);

    return [
      ["=== THỐNG KÊ TỔNG QUAN ==="],
      [`Tổng số đánh giá:,${totalEvaluations}`],
      [`Số ứng viên:,${uniqueCandidates}`],
      [""],
      ["=== PHÂN LOẠI THEO KẾT QUẢ ==="],
      [`Chấp nhận:,${acceptCount},${((acceptCount / totalEvaluations) * 100).toFixed(1)}%`],
      [`Từ chối:,${rejectCount},${((rejectCount / totalEvaluations) * 100).toFixed(1)}%`],
      [`Tạm giữ:,${holdCount},${((holdCount / totalEvaluations) * 100).toFixed(1)}%`],
      [`Chuyển tiếp:,${forwardCount},${((forwardCount / totalEvaluations) * 100).toFixed(1)}%`],
      [""],
      ["=== PHÂN LOẠI THEO GIAI ĐOẠN ==="],
      [`Sàng lọc CV:,${screeningCount},${((screeningCount / totalEvaluations) * 100).toFixed(1)}%`],
      [`Phỏng vấn vòng 1:,${r1Count},${((r1Count / totalEvaluations) * 100).toFixed(1)}%`],
      [`Phỏng vấn vòng 2:,${r2Count},${((r2Count / totalEvaluations) * 100).toFixed(1)}%`],
      [`Quyết định cuối:,${finalCount},${((finalCount / totalEvaluations) * 100).toFixed(1)}%`],
      [""],
      ["=== ĐIỂM TRUNG BÌNH ==="],
      [`Điểm tổng thể:,${avgOverall}`],
      [`Điểm kỹ thuật:,${avgTechnical}`],
      [`Điểm văn hóa:,${avgCulture}`],
      [`Điểm giao tiếp:,${avgCommunication}`],
      [""],
      [`Báo cáo xuất lúc:,${new Date().toLocaleString('vi-VN')}`]
    ];
  }

  /**
   * Export evaluations by evaluator to CSV
   */
  static exportByEvaluatorToCSV(evaluations: EvaluationWithCandidate[]): void {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Group by evaluator
      const byEvaluator = evaluations.reduce((acc, evaluation) => {
        const key = evaluation.evaluator_name;
        if (!acc[key]) {
          acc[key] = [];
        }
        acc[key].push(evaluation);
        return acc;
      }, {} as Record<string, EvaluationWithCandidate[]>);

      const sections: string[][] = [
        ["=== BÁO CÁO ĐÁNH GIÁ THEO NGƯỜI ĐÁNH GIÁ ==="],
        [""]
      ];

      // For each evaluator
      Object.entries(byEvaluator).forEach(([evaluatorName, evals]) => {
        const acceptCount = evals.filter(e => e.evaluation_type === 'accept').length;
        const rejectCount = evals.filter(e => e.evaluation_type === 'reject').length;
        const holdCount = evals.filter(e => e.evaluation_type === 'hold').length;
        const forwardCount = evals.filter(e => e.evaluation_type === 'forward').length;
        const avgRating = (evals.reduce((sum, e) => sum + e.overall_rating, 0) / evals.length).toFixed(2);

        sections.push(
          [`Người đánh giá:,"${evaluatorName}"`],
          [`Vai trò:,"${evals[0].evaluator_role}"`],
          [`Tổng số đánh giá:,${evals.length}`],
          [`Chấp nhận:,${acceptCount}`],
          [`Từ chối:,${rejectCount}`],
          [`Tạm giữ:,${holdCount}`],
          [`Chuyển tiếp:,${forwardCount}`],
          [`Điểm TB:,${avgRating}`],
          [""]
        );
      });

      const csvContent = sections.map(row => row.join(",")).join("\n");

      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Bao_Cao_Theo_Nguoi_Danh_Gia_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Evaluator report export error:", error);
      throw error;
    }
  }
}
