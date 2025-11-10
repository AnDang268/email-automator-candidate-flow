/**
 * 📊 Evaluation Export Service
 *
 * Exports evaluation reports to CSV/Excel format with UTF-8 support
 */

import ExcelJS from 'exceljs';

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
   * Export evaluation overview report to Excel (matching UI table exactly)
   */
  static async exportOverviewToExcel(evaluations: EvaluationWithCandidate[]): Promise<void> {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Create workbook and worksheet
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Đánh giá tổng quan');

      // Define columns - matching UI columns exactly
      worksheet.columns = [
        { header: 'Ứng viên', key: 'candidate_name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Giai đoạn', key: 'stage', width: 20 },
        { header: 'Quyết định', key: 'decision', width: 15 },
        { header: 'Rating', key: 'rating', width: 10 },
        { header: 'Người đánh giá', key: 'evaluator', width: 30 },
        { header: 'Ngày đánh giá', key: 'date', width: 15 }
      ];

      // Style header row
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };
      worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
      worksheet.getRow(1).height = 25;

      // Add data rows
      evaluations.forEach((evaluation) => {
        worksheet.addRow({
          candidate_name: evaluation.candidate_name,
          email: evaluation.candidate_email,
          stage: STAGE_LABELS[evaluation.evaluation_stage],
          decision: TYPE_LABELS[evaluation.evaluation_type],
          rating: evaluation.overall_rating,
          evaluator: `${evaluation.evaluator_name} (${evaluation.evaluator_role})`,
          date: new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN')
        });
      });

      // Apply borders to all cells
      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      });

      // Generate buffer and download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Danh_Gia_Tong_Quan_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Excel export error:", error);
      throw error;
    }
  }

  /**
   * Export detailed candidate evaluation history to Excel (matching UI table exactly)
   */
  static async exportCandidateDetailToExcel(
    candidateName: string,
    evaluations: EvaluationWithCandidate[]
  ): Promise<void> {
    try {
      if (!evaluations || evaluations.length === 0) {
        throw new Error("Không có dữ liệu để xuất");
      }

      // Get candidate info from first evaluation
      const firstEval = evaluations[0];

      // Create workbook and worksheet
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Chi tiết đánh giá');

      // Add candidate information header
      worksheet.mergeCells('A1:D1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'THÔNG TIN ỨNG VIÊN';
      titleCell.font = { bold: true, size: 14 };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF2E5090' }
      };
      titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).height = 30;

      // Add candidate details
      worksheet.getCell('A2').value = 'Họ tên:';
      worksheet.getCell('B2').value = firstEval.candidate_name;
      worksheet.getCell('C2').value = 'Email:';
      worksheet.getCell('D2').value = firstEval.candidate_email;

      worksheet.getCell('A3').value = 'Điện thoại:';
      worksheet.getCell('B3').value = firstEval.candidate_phone || '-';
      worksheet.getCell('C3').value = 'Trạng thái:';
      worksheet.getCell('D3').value = firstEval.candidate_status;

      // Style candidate info cells
      ['A2', 'C2', 'A3', 'C3'].forEach(cell => {
        worksheet.getCell(cell).font = { bold: true };
        worksheet.getCell(cell).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE7E6E6' }
        };
      });

      worksheet.getRow(2).height = 25;
      worksheet.getRow(3).height = 25;

      // Add empty row for spacing
      worksheet.addRow([]);

      // Define evaluation history columns - starting at row 5
      const headerRow = worksheet.getRow(5);
      const columns = [
        { header: 'Giai đoạn', key: 'stage', width: 20 },
        { header: 'Quyết định', key: 'decision', width: 15 },
        { header: 'Rating tổng thể', key: 'overall_rating', width: 15 },
        { header: 'Kỹ thuật', key: 'technical_rating', width: 12 },
        { header: 'Văn hóa', key: 'cultural_rating', width: 12 },
        { header: 'Giao tiếp', key: 'communication_rating', width: 12 },
        { header: 'Điểm mạnh', key: 'strengths', width: 30 },
        { header: 'Điểm yếu', key: 'weaknesses', width: 30 },
        { header: 'Ghi chú', key: 'notes', width: 30 },
        { header: 'Lý do quyết định', key: 'decision_reason', width: 30 },
        { header: 'Người đánh giá', key: 'evaluator', width: 30 },
        { header: 'Ngày đánh giá', key: 'date', width: 15 },
        { header: 'PV tiếp theo', key: 'next_interview', width: 15 }
      ];

      // Set column widths
      columns.forEach((col, index) => {
        worksheet.getColumn(index + 1).width = col.width;
        headerRow.getCell(index + 1).value = col.header;
      });

      // Style evaluation history header row
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
      headerRow.height = 25;

      // Add evaluation data rows
      evaluations.forEach((evaluation) => {
        const dataRow = worksheet.addRow([
          STAGE_LABELS[evaluation.evaluation_stage],
          TYPE_LABELS[evaluation.evaluation_type],
          evaluation.overall_rating,
          evaluation.technical_rating,
          evaluation.cultural_fit_rating,
          evaluation.communication_rating,
          evaluation.strengths && evaluation.strengths.length > 0 ? evaluation.strengths.join('; ') : '-',
          evaluation.weaknesses && evaluation.weaknesses.length > 0 ? evaluation.weaknesses.join('; ') : '-',
          evaluation.notes || '-',
          evaluation.decision_reason || '-',
          `${evaluation.evaluator_name} (${evaluation.evaluator_role})`,
          new Date(evaluation.evaluated_at).toLocaleDateString('vi-VN'),
          evaluation.next_interview_date ? new Date(evaluation.next_interview_date).toLocaleDateString('vi-VN') : '-'
        ]);
      });

      // Apply borders to all cells
      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      });

      // Generate buffer and download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      const link = document.createElement("a");
      const safeName = candidateName.replace(/[^a-zA-Z0-9-_]/g, '_');
      link.href = URL.createObjectURL(blob);
      link.download = `Chi_Tiet_${safeName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();

      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Excel detail export error:", error);
      throw error;
    }
  }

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

      // Get candidate info from first evaluation
      const firstEval = evaluations[0];

      // Create candidate information header
      const candidateInfo = [
        "THÔNG TIN ỨNG VIÊN",
        "",
        `"Họ tên:","${firstEval.candidate_name}","Email:","${firstEval.candidate_email}"`,
        `"Điện thoại:","${firstEval.candidate_phone || '-'}","Trạng thái:","${firstEval.candidate_status}"`,
        "",
        "LỊCH SỬ ĐÁNH GIÁ",
        ""
      ];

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
        ...candidateInfo,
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
