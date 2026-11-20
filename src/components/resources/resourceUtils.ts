import { UserResource } from "@/types/user-resource";
import { ResourceHandoverData } from "../ResourceHandoverPrintTemplate";
import { getPrintTheme } from "@/utils/printTheme";

export const formatResourceNotes = (resource: any): string => {
  const notesParts: string[] = [];

  if (resource.notes) notesParts.push(resource.notes);
  if (
    resource.resource_description &&
    resource.resource_description !== resource.resource_name
  ) {
    notesParts.push(`Mô tả: ${resource.resource_description}`);
  }

  if (
    resource.registered_email &&
    resource.registered_email !== resource.username
  ) {
    notesParts.push(`Email đăng ký: ${resource.registered_email}`);
  }

  if (resource.mfa_enabled) {
    let mfaLabel = `2FA: Bật`;
    if (resource.mfa_method) mfaLabel += ` (${resource.mfa_method})`;
    if (resource.recovery_contact)
      mfaLabel += ` - Phục hồi: ${resource.recovery_contact}`;
    notesParts.push(mfaLabel);
  }

  if (resource.physical_location)
    notesParts.push(`Vị trí: ${resource.physical_location}`);
  if (resource.os_environment)
    notesParts.push(`Cấu hình/OS: ${resource.os_environment}`);

  return notesParts.join(" | ");
};

export const fetchHandoverData = async (
  resourceOrResources: UserResource | UserResource[],
  employeesList: any[],
  supabase: any,
  formatResourceNotes: (res: any) => string,
): Promise<ResourceHandoverData | null> => {
  const resources = Array.isArray(resourceOrResources)
    ? resourceOrResources
    : [resourceOrResources];
  if (resources.length === 0) return null;

  const firstResource = resources[0];
  const employeeId = firstResource.employee_id || firstResource.user_id;

  let receiverName = "";
  let receiverDept = "";
  const emp = employeesList.find(
    (e) => e.id === employeeId || (e as any).user_id === employeeId,
  );

  if (emp) {
    receiverName = emp.full_name;
    receiverDept = emp.department;
  } else {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, department")
      .eq("id", firstResource.user_id)
      .single();
    if (profile) {
      receiverName = profile.full_name;
      receiverDept = profile.department || "";
    }
  }

  const handoverResources = await Promise.all(
    resources.map(async (resource) => {
      let assetSerial = "";
      if (resource.related_asset_id && resource.related_asset_id.length > 20) {
        const { data: assetData } = await supabase
          .from("assets")
          .select("asset_code, asset_name, serial_number, model, notes")
          .eq("id", resource.related_asset_id)
          .single();

        if (assetData) {
          assetSerial = assetData.serial_number || "";
        }
      }

      return {
        resource_name: resource.resource_name,
        resource_type: resource.resource_type,
        username: resource.username || "",
        email:
          (resource.details as any)?.registered_email ||
          (resource as any).registered_email ||
          "",
        device_serial: assetSerial || (resource as any).device_serial || "",
        license_key: resource.license_key || "",
        version: (resource.details as any)?.version || "",
        edition: (resource.details as any)?.edition || "",
        allocated_date: resource.allocated_date
          ? new Date(resource.allocated_date).toLocaleDateString("vi-VN")
          : new Date().toLocaleDateString("vi-VN"),
        expiry_date: resource.expiry_date
          ? new Date(resource.expiry_date).toLocaleDateString("vi-VN")
          : "Không có",
        condition: (resource.details as any)?.condition || "",
        notes: formatResourceNotes(resource),
        quantity: resource.quantity ?? 1,
        access_url: resource.access_url || "",
        password: resource.password || "",
        sub_modules:
          (resource.details as any)?.sub_modules ||
          (resource as any).sub_modules ||
          "",
        installed_on_asset:
          resource.installed_on_asset ||
          (resource.details as any)?.installed_on_asset ||
          "",
        related_asset_id: resource.related_asset_id || "",
        id: resource.id,
      };
    }),
  );

  const storedSenderId = (firstResource as any).sender_user_id;
  const storedItId = (firstResource as any).it_user_id;

  const dbSenderRep = storedSenderId
    ? employeesList.find((e) => e.id === storedSenderId)
    : null;
  const dbItRep = storedItId
    ? employeesList.find((e) => e.id === storedItId)
    : null;

  let existingStatus = "PENDING";
  let existingSigUrl = undefined;
  let hData: any = null;

  try {
    if (firstResource.batch_id) {
      // First look for any SIGNED handover in the batch for this specific employee
      let signedQuery = supabase
        .from("asset_handovers")
        .select("status, signature_url, employee_id")
        .eq("batch_id", firstResource.batch_id)
        .eq("status", "SIGNED")
        .order("created_at", { ascending: false });

      if (employeeId) {
        signedQuery = signedQuery.eq("employee_id", employeeId);
      }

      const { data: signedData } = await signedQuery.limit(1).maybeSingle();
      hData = signedData;

      // If not found, look for PENDING
      if (!hData) {
        let pendingQuery = supabase
          .from("asset_handovers")
          .select("status, signature_url, employee_id")
          .eq("batch_id", firstResource.batch_id)
          .eq("status", "PENDING")
          .order("created_at", { ascending: false });

        if (employeeId) {
          pendingQuery = pendingQuery.eq("employee_id", employeeId);
        }

        const { data: pendingData } = await pendingQuery.limit(1).maybeSingle();
        hData = pendingData;
      }
    }

    if (!hData && firstResource.id) {
      // Try to find a SIGNED handover first by resource ID and employee
      let signedResQuery = supabase
        .from("asset_handovers")
        .select("status, signature_url, employee_id")
        .filter("resources", "cs", JSON.stringify([{ id: firstResource.id }]))
        .eq("status", "SIGNED")
        .order("created_at", { ascending: false });

      if (employeeId) {
        signedResQuery = signedResQuery.eq("employee_id", employeeId);
      }

      const { data: signedData } = await signedResQuery.limit(1).maybeSingle();
      hData = signedData;

      // Fallback to PENDING
      if (!hData) {
        let pendingResQuery = supabase
          .from("asset_handovers")
          .select("status, signature_url, employee_id")
          .filter("resources", "cs", JSON.stringify([{ id: firstResource.id }]))
          .order("created_at", { ascending: false });

        if (employeeId) {
          pendingResQuery = pendingResQuery.eq("employee_id", employeeId);
        }

        const { data: pendingData } = await pendingResQuery.limit(1).maybeSingle();
        hData = pendingData;
      }
    }

    // Fallback: If no signature was found yet, check if this employee has ANY signed handover in asset_handovers
    if ((!hData || !hData.signature_url) && employeeId) {
      const { data: empSignedData } = await supabase
        .from("asset_handovers")
        .select("status, signature_url, employee_id, signed_at")
        .eq("employee_id", employeeId)
        .eq("status", "SIGNED")
        .not("signature_url", "is", null)
        .order("signed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (empSignedData?.signature_url) {
        hData = empSignedData;
      }
    }

    // Fallback: Check employee's signature_url in employees table
    if ((!hData || !hData.signature_url) && emp?.signature_url) {
      hData = {
        status: "SIGNED",
        signature_url: emp.signature_url,
        employee_id: employeeId,
      };
    }

    if (hData) {
      existingStatus = hData.status;
      existingSigUrl = hData.signature_url;
    }
  } catch (err) {
    console.warn("Could not fetch existing signature status", err);
  }

  const displayBatchId =
    firstResource.batch_id && firstResource.batch_id.startsWith("BBBG-")
      ? firstResource.batch_id
      : firstResource.batch_id ||
        `BBBG-F-${(firstResource.id || crypto.randomUUID()).substring(0, 8)}`;

  // Dynamically detect recall status and details from database records
  const revokedResources = resources.filter((r) => r.status === "REVOKED");
  const isRecall =
    revokedResources.length > 0 && revokedResources.length === resources.length;
  const recallReason =
    revokedResources.map((r) => (r as any).recall_reason).filter(Boolean)[0] ||
    "";
  const recallDate =
    revokedResources.map((r) => (r as any).recall_date).filter(Boolean)[0] ||
    "";

  // Intelligently determine the authentic handover / document date:
  // 1. If we found a signed handover record (hData) with signed_at or created_at, prioritize it
  // 2. Otherwise, find the earliest authentic date among the resources in the batch (avoiding later added/merged items taking over)
  const validDates = resources
    .map((r: any) => r.handover_date || r.allocated_date || r.assigned_at)
    .filter(Boolean)
    .sort();

  const effectiveHandoverDate =
    (hData as any)?.signed_at ||
    (hData as any)?.created_at ||
    validDates[0] ||
    (firstResource as any).handover_date ||
    (firstResource as any).allocated_date ||
    new Date().toISOString();

  const isTflexTarget = Boolean(
    emp?.employee_code?.toUpperCase().includes("TFLEX") ||
    receiverDept?.toUpperCase().includes("TFLEX") ||
    (firstResource as any).employee_code?.toUpperCase().includes("TFLEX") ||
    (firstResource as any).department?.toUpperCase().includes("TFLEX")
  );

  const effectiveItName =
    dbItRep?.full_name || (firstResource as any).it_name || "Đặng Hoàng Ân";
  const effectiveItDept =
    dbItRep?.department || (firstResource as any).it_dept || "IT Department";

  const effectiveSenderName = isTflexTarget
    ? effectiveItName
    : (dbSenderRep?.full_name || (firstResource as any).sender_name || "");

  const effectiveSenderDept = isTflexTarget
    ? effectiveItDept
    : (dbSenderRep?.department || (firstResource as any).sender_dept || "");

  return {
    id: displayBatchId,
    created_at: effectiveHandoverDate,
    signed_at: (hData as any)?.signed_at,
    status: existingStatus,
    signature_url: existingSigUrl,
    employee_code:
      emp?.employee_code ||
      firstResource.user_id ||
      (firstResource as any).employee_id ||
      "",
    employee_name: receiverName || "",
    department: receiverDept || "",
    position: emp?.position || (firstResource as any).profiles?.position || "",
    senderName: effectiveSenderName,
    senderDept: effectiveSenderDept,
    itName: effectiveItName,
    itDept: effectiveItDept,
    resources: handoverResources,
    isRecall,
    recallReason,
    recallDate,
  } as ResourceHandoverData;
};

export const generateBatchId = async (supabase: any): Promise<string> => {
  try {
    const [{ data: urData }, { data: ahData }] = await Promise.all([
      supabase
        .from("user_resources")
        .select("batch_id")
        .ilike("batch_id", "BBBG-%"),
      supabase
        .from("asset_handovers")
        .select("batch_id")
        .ilike("batch_id", "BBBG-%"),
    ]);

    let maxNum = 0;
    const allBatches = [
      ...(urData || []).map((r: any) => r.batch_id),
      ...(ahData || []).map((r: any) => r.batch_id),
    ];

    for (const b of allBatches) {
      if (!b) continue;
      const match = b.match(/BBBG-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }

    const nextNum = maxNum + 1;
    return `BBBG-${nextNum.toString().padStart(5, "0")}`;
  } catch (err) {
    console.error("Error generating batch ID:", err);
    return `BBBG-${Math.floor(Math.random() * 90000) + 10000}`;
  }
};

export const handleOpenHandoverWindow = (
  handoverData: ResourceHandoverData,
) => {
  const theme = getPrintTheme();
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const htmlContent = `
    <html>
      <head>
        <title>BIÊN BẢN BÀN GIAO TÀI SẢN & TÀI NGUYÊN</title>
        ${theme.fontLink}
        <style>
          body { font-family: ${theme.fontFamily}; padding: 40px; color: #1a1a1a; line-height: 1.5; }
          .header { text-align: center; margin-bottom: 30px; }
          .document-title { font-weight: bold; font-size: ${theme.sizes.title}; margin: 20px 0; text-decoration: underline; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #000; padding: 8px; text-align: left; font-size: ${theme.sizes.tableCell}; }
          th { background-color: #f2f2f2; font-weight: bold; text-align: center; font-size: ${theme.sizes.tableHeader}; }
          .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 50px; text-align: center; }
          .signature-box { height: 120px; border-bottom: 1px dashed #ccc; margin-top: 10px; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 20px;">
          <button onclick="window.print()" style="padding: 10px 20px; cursor: pointer;">🖨️ IN PHIẾU</button>
        </div>
        <div class="header">
          <div style="font-weight: bold; font-size: ${theme.sizes.subtitle};">CÔNG TY CỔ PHẦN KIẾN THÀNH TÍN</div>
          <div class="document-title">BIÊN BẢN BÀN GIAO TÀI SẢN & TÀI NGUYÊN</div>
          <div>Số BB: ${handoverData.id || "N/A"}</div>
        </div>
        <p>Bên giao: ${handoverData.senderName} (${handoverData.senderDept}) & ${handoverData.itName} (${handoverData.itDept})</p>
        <p>Bên nhận: ${handoverData.employee_name} (${handoverData.department})</p>
        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>Tên tài sản / Tài nguyên</th>
              <th>SL</th>
              <th>Mã/Serial/Key</th>
              <th>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            ${handoverData.resources
              .map(
                (res: any, idx: number) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${res.resource_name}</td>
                <td>${res.quantity}</td>
                <td>${res.device_serial || res.license_key || "N/A"}</td>
                <td>${res.notes}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
        <div class="signatures">
          <div><p>ĐẠI DIỆN NHÂN SỰ</p><div class="signature-box"></div><p>${handoverData.senderName}</p></div>
          <div><p>ĐẠI DIỆN IT</p><div class="signature-box"></div><p>${handoverData.itName}</p></div>
          <div><p>NGƯỜI NHẬN</p><div class="signature-box"></div><p>${handoverData.employee_name}</p></div>
        </div>
      </body>
    </html>
  `;
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};
