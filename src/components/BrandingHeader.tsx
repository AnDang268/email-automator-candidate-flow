import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface BrandingHeaderProps {
  companyId?: string | null;
  badgeText?: string;
  className?: string;
}

export const BrandingHeader: React.FC<BrandingHeaderProps> = ({
  companyId,
  badgeText = "Ban Giám Đốc",
  className = "",
}) => {
  // Fetch company info dynamically from database
  const { data: companyInfo } = useQuery({
    queryKey: ["company_branding_header", companyId],
    queryFn: async () => {
      if (companyId) {
        const { data, error } = await supabase
          .from("company_info")
          .select("*")
          .eq("id", companyId)
          .maybeSingle();
        if (!error && data) return data;
      }

      // Fallback to active/default company
      const { data, error } = await supabase
        .from("company_info")
        .select("*")
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      if (!error && data) return data;

      // Final fallback if no database record exists
      return {
        company_name: "KIÊN THÀNH TÍN",
        company_logo_url: "/logo-ktt-do.png",
      };
    },
  });

  const logoUrl = companyInfo?.company_logo_url || companyInfo?.logo_url;
  const companyName = companyInfo?.company_name || "KIÊN THÀNH TÍN";

  return (
    <header
      className={`relative z-10 w-full max-w-2xl mx-auto px-4 pt-6 flex items-center justify-between border-b border-slate-200/40 pb-4 ${className}`}
    >
      <div className="flex items-center gap-4">
        {logoUrl && (
          <img
            src={logoUrl}
            alt="Logo"
            className="h-11 w-auto object-contain max-w-[180px] transition-all duration-300 drop-shadow-sm"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (target.src && target.src.includes("http") && !target.src.startsWith(window.location.origin)) {
                target.src = "/logo-ktt-do.png";
              } else {
                target.style.display = "none";
              }
            }}
          />
        )}
        <span className="text-sm md:text-base font-black tracking-tight text-slate-800 uppercase">
          {companyName}
        </span>
      </div>
      <span className="text-[10px] md:text-xs font-black tracking-widest text-slate-500 uppercase bg-slate-100/80 px-3 py-1 rounded-full border border-slate-200/60 shadow-sm">
        {badgeText}
      </span>
    </header>
  );
};

export default BrandingHeader;
