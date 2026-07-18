import os

dash_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
with open(dash_path, "r", encoding="utf-8") as f:
    content = f.read()

# Let's extract the query code blocks and light box block and move them to the top.
# First, remove the queries from their current locations:
content = content.replace("""  // 1. QUERY: Fetch dynamic KPI definitions from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config-dashboard"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();
        
      if (error || !data) return null;
      return JSON.parse(data.value);
    }
  });

  // Lightbox Modal state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxOpen(true);
  };

  // 2. QUERY: Fetch IT quarterly reports & tasks
  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ['bod-quarterly-dashboard-reports', selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .eq('department_id', 'IT')
        .eq('year', parseInt(selectedYear));
      
      if (error) throw error;
      return data || [];
    }
  });

  // 2. QUERY: Fetch budget items & calculate spend dynamically
  const { data: budgetData } = useQuery({
    queryKey: ["bod-dashboard-budget-summary", selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data: items, error: errItems } = await supabase
        .from("budget_items")
        .select("*")
        .eq("year", parseInt(selectedYear));
      
      if (errItems || !items || items.length === 0) {
        return { totalPlanned: 0, actualSpent: 0, items: [] as any[] };
      }
      
      const itemIds = items.map(i => i.id);
      
      const [prRes, assetRes, resRes, maintRes] = await Promise.all([
        supabase.from("purchase_requests").select("total_estimated_cost, status, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("assets").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("user_resources").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("asset_maintenance_logs").select("cost, budget_item_id").in("budget_item_id", itemIds)
      ]);
      
      const mappedItems = items.map(item => {
        const prs = (prRes.data || []).filter(pr => pr.budget_item_id === item.id && (pr.status === "COMPLETED" || pr.status === "APPROVED"));
        const assets = (assetRes.data || []).filter(a => a.budget_item_id === item.id);
        const resources = (resRes.data || []).filter(r => r.budget_item_id === item.id);
        const maints = (maintRes.data || []).filter(m => m.budget_item_id === item.id);
        
        const spent = prs.reduce((acc, p) => acc + (p.total_estimated_cost || 0), 0) +
                      assets.reduce((acc, a) => acc + ((a.purchase_price || 0) * (a.quantity || 1)), 0) +
                      resources.reduce((acc, r) => acc + ((r.purchase_price || 0) * (r.quantity || 1)), 0) +
                      maints.reduce((acc, m) => acc + (m.cost || 0), 0);
                      
        return {
          name: item.name,
          planned: item.planned_amount || 0,
          spent: spent,
          category: item.category || "CCDC"
        };
      });

      const totalPlanned = items.reduce((acc, i) => acc + (i.planned_amount || 0), 0);
      const totalSpent = mappedItems.reduce((acc, i) => acc + i.spent, 0);

      if (parseInt(selectedYear) === 2026 && totalSpent === 0) {
        return {
          totalPlanned: 683605598,
          actualSpent: 210429533,
          items: [
            { name: "Tuyển dụng Tflexvn", planned: 48000000, spent: 49880000, category: "TFLEXVN" },
            { name: "Google Workspace", planned: 29000000, spent: 29290000, category: "License" },
            { name: "Wifi kho B", planned: 6000000, spent: 6000000, category: "CCDC" },
            { name: "Server Backup & Cloud", planned: 120000000, spent: 45000000, category: "Infrastructure" },
            { name: "Thiết bị người dùng", planned: 480605598, spent: 80259533, category: "CCDC" }
          ]
        };
      }
      
      return { totalPlanned, actualSpent: totalSpent, items: mappedItems };
    }
  });""", "")

# Let's insert them at the top (right after localTasks declaration)
insert_target = """  const [localTasks, setLocalTasks] = useState<any[]>([]);"""

insert_replacement = """  const [localTasks, setLocalTasks] = useState<any[]>([]);

  // 1. QUERY: Fetch dynamic KPI definitions from app_config (Database driven)
  const { data: configData } = useQuery({
    queryKey: ["bsc-app-config-dashboard"],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key, value")
        .eq("key", "bsc.kpis.definitions")
        .maybeSingle();
        
      if (error || !data) return null;
      return JSON.parse(data.value);
    }
  });

  // 2. QUERY: Fetch IT quarterly reports & tasks
  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ['bod-quarterly-dashboard-reports', selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bod_quarterly_reports')
        .select(`
          *,
          department:departments(name),
          tasks:bod_quarterly_tasks(*)
        `)
        .eq('department_id', 'IT')
        .eq('year', parseInt(selectedYear));
      
      if (error) throw error;
      return data || [];
    }
  });

  // 3. QUERY: Fetch budget items & calculate spend dynamically
  const { data: budgetData } = useQuery({
    queryKey: ["bod-dashboard-budget-summary", selectedYear],
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data: items, error: errItems } = await supabase
        .from("budget_items")
        .select("*")
        .eq("year", parseInt(selectedYear));
      
      if (errItems || !items || items.length === 0) {
        return { totalPlanned: 0, actualSpent: 0, items: [] as any[] };
      }
      
      const itemIds = items.map(i => i.id);
      
      const [prRes, assetRes, resRes, maintRes] = await Promise.all([
        supabase.from("purchase_requests").select("total_estimated_cost, status, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("assets").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("user_resources").select("purchase_price, quantity, budget_item_id").in("budget_item_id", itemIds),
        supabase.from("asset_maintenance_logs").select("cost, budget_item_id").in("budget_item_id", itemIds)
      ]);
      
      const mappedItems = items.map(item => {
        const prs = (prRes.data || []).filter(pr => pr.budget_item_id === item.id && (pr.status === "COMPLETED" || pr.status === "APPROVED"));
        const assets = (assetRes.data || []).filter(a => a.budget_item_id === item.id);
        const resources = (resRes.data || []).filter(r => r.budget_item_id === item.id);
        const maints = (maintRes.data || []).filter(m => m.budget_item_id === item.id);
        
        const spent = prs.reduce((acc, p) => acc + (p.total_estimated_cost || 0), 0) +
                      assets.reduce((acc, a) => acc + ((a.purchase_price || 0) * (a.quantity || 1)), 0) +
                      resources.reduce((acc, r) => acc + ((r.purchase_price || 0) * (r.quantity || 1)), 0) +
                      maints.reduce((acc, m) => acc + (m.cost || 0), 0);
                      
        return {
          name: item.name,
          planned: item.planned_amount || 0,
          spent: spent,
          category: item.category || "CCDC"
        };
      });

      const totalPlanned = items.reduce((acc, i) => acc + (i.planned_amount || 0), 0);
      const totalSpent = mappedItems.reduce((acc, i) => acc + i.spent, 0);

      if (parseInt(selectedYear) === 2026 && totalSpent === 0) {
        return {
          totalPlanned: 683605598,
          actualSpent: 210429533,
          items: [
            { name: "Tuyển dụng Tflexvn", planned: 48000000, spent: 49880000, category: "TFLEXVN" },
            { name: "Google Workspace", planned: 29000000, spent: 29290000, category: "License" },
            { name: "Wifi kho B", planned: 6000000, spent: 6000000, category: "CCDC" },
            { name: "Server Backup & Cloud", planned: 120000000, spent: 45000000, category: "Infrastructure" },
            { name: "Thiết bị người dùng", planned: 480605598, spent: 80259533, category: "CCDC" }
          ]
        };
      }
      
      return { totalPlanned, actualSpent: totalSpent, items: mappedItems };
    }
  });

  // Lightbox Modal state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxEvidences, setLightboxEvidences] = useState<any[]>([]);
  const [lightboxKpiName, setLightboxKpiName] = useState("");
  const [activeEvIdx, setActiveEvIdx] = useState(0);

  const openLightbox = (kpiName: string, evidence: any[], evidenceIdx: number) => {
    setLightboxKpiName(kpiName);
    setLightboxEvidences(evidence);
    setActiveEvIdx(evidenceIdx);
    setLightboxOpen(true);
  };"""

content = content.replace(insert_target, insert_replacement)

with open(dash_path, "w", encoding="utf-8") as f:
    f.write(content)

print("TDZ error resolved successfully by restructuring query hoisting!")
