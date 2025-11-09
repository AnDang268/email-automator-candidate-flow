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
   * Export evaluation overview report to CSV (matching UI table exactly)
   */
  static exportOverviewToCSV(evaluations: EvaluationWithCandidate[]): void {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Create CSV headers - matching UI columns exactly
      const headers = [
        "Ứng viên",
        "Email",
        "Giai đoạn",
        "Quyết định",
        "Rating",
        "Người đánh giá",
        "Ngày đánh giá"
      ];

      // Create CSV rows - matching UI display
      const rows = evaluations.map((evaluation) => {
        return [
          `"${evaluation.candidate_name}"`,
          `"${evaluation.candidate_email}"`,
          `"${STAGE_LABELS[evaluation.evaluation_stage]}"`,
          `"${TYPE_LABELS[evaluation.evaluation_type]}"`,
          evaluation.overall_rating.toString(),
          `"${evaluation.evaluator_name} (${evaluation.evaluator_role})"`,
          new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN')
        ];
      });

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.join(","))
      ].join("\n");

      // Add BOM for UTF-8 encoding (Excel compatibility)
      const BOM = "\uFEFF";
      const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });

      // Download file
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Danh_Gia_Tong_Quan_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("CSV export error:", error);
      throw error;
    }
  }

  /**
   * Export detailed candidate evaluation history to CSV (matching UI table exactly)
   */
  static exportCandidateDetailToCSV(
    candidateName: string,
    evaluations: EvaluationWithCandidate[]
  ): void {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Create CSV headers - matching UI columns exactly
      const headers = [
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

      // Create CSV rows - matching UI display
      const rows = evaluations.map((evaluation) => {
        return [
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
          new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN'),
          evaluation.next_interview_date ? new Date(evaluation.next_interview_date).toLocaleDateString('vi-VN') : '-'
        ];
      });

      const csvContent = [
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
      link.download = `Chi_Tiet_${safeName}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Candidate detail CSV export error:", error);
      throw error;
    }
  }

}
