import os

bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

with open(bsc_path, "r", encoding="utf-8") as f:
    content = f.read()

open_lightbox_pattern = """  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number, kpiId?: string) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxKpiId(kpiId || null);
    setIsEditingEvidence(false);
    setEditFile(null);
    setEditPreview(null);
    setLightboxOpen(true);
  };"""

new_handlers = """  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number, kpiId?: string) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxKpiId(kpiId || null);
    setIsEditingEvidence(false);
    setEditFile(null);
    setEditPreview(null);
    setLightboxOpen(true);
  };

  const handleAddKpi = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const perspective = formData.get("perspective") as string;
    const objective = formData.get("objective") as string;
    const kpiName = formData.get("kpiName") as string;
    const targetText = formData.get("targetText") as string;
    const target = parseFloat(formData.get("target") as string || "0");
    const weightVal = parseFloat(formData.get("weight") as string || "0") / 100;
    const formula = formData.get("formula") as string || "";
    const unit = formData.get("unit") as string || "";

    const newKpiId = `${selectedDept.toLowerCase()}-kpi-${Date.now()}`;
    const newKpi = {
      id: newKpiId,
      perspective,
      stt: (configData?.definitions?.[selectedDept]?.length || FALLBACK_KPI_DEFINITIONS[selectedDept]?.length || 0) + 1,
      objective,
      name: kpiName,
      unit,
      weight: weightVal,
      direction: "higher_better",
      formula,
      target,
      targetText,
      evidence: []
    };

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = [...(currentDefs[selectedDept] || []), newKpi];
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      setIsAddKpiOpen(false);
      toast({
        title: "Thêm thành công",
        description: `Chỉ số KPI "${objective}" đã được tạo.`,
        variant: "default"
      });
    } catch (err: any) {
      console.error("Add KPI error:", err);
      toast({
        title: "Lỗi thêm mới",
        description: err.message || "Không thể lưu chỉ số KPI mới.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteKpi = async (kpiId: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa chỉ số KPI này? Hành động này không thể hoàn tác.")) return;

    try {
      const currentDefs = configData?.definitions || FALLBACK_KPI_DEFINITIONS;
      const updatedDeptKpis = (currentDefs[selectedDept] || []).filter((k: any) => k.id !== kpiId);
      const updatedDefinitions = {
        ...currentDefs,
        [selectedDept]: updatedDeptKpis
      };

      const { error: dbErr } = await supabase
        .from("app_config")
        .update({ value: JSON.stringify(updatedDefinitions) })
        .eq("key", "bsc.kpis.definitions");

      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["bsc-app-config"] });
      toast({
        title: "Xóa thành công",
        description: "Chỉ số KPI đã được loại bỏ.",
        variant: "default"
      });
    } catch (err: any) {
      console.error("Delete KPI error:", err);
      toast({
        title: "Lỗi xóa KPI",
        description: err.message || "Không thể xóa chỉ số KPI này.",
        variant: "destructive"
      });
    }
  };"""

if open_lightbox_pattern in content:
    content = content.replace(open_lightbox_pattern, new_handlers)
    print("Injected handleAddKpi and handleDeleteKpi successfully!")
else:
    print("ERROR: openLightbox pattern not found!")

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(content)
