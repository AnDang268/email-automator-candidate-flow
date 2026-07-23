import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { docSignService, DocSignTemplate } from "@/services/docSignService";
import { FileText, Search, Loader2 } from "lucide-react";
import TemplateSelectorDialog from "@/components/TemplateSelectorDialog";
import { useNavigate } from "react-router-dom";

export default function TemplateGallery() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<DocSignTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<DocSignTemplate | null>(
    null,
  );

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    const result = await docSignService.getTemplates();
    if (result.success && result.data) {
      setTemplates(result.data);
    }
    setLoading(false);
  };

  const categories = [
    "all",
    ...Array.from(new Set(templates.map((t) => t.category))),
  ];

  const filteredTemplates = templates.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleUseTemplate = (template: DocSignTemplate) => {
    setActiveTemplate(template);
    setIsSelectorOpen(true);
  };

  const handleSuccess = (docId: string) => {
    navigate(`/wiki/signer/${docId}`); // Adjust path as per actual signing page
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-10 h-10 animate-spin mb-4" />
        <p className="text-sm font-medium">Đang tải thư viện mẫu...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Tìm kiếm mẫu tài liệu..."
            className="pl-9 bg-white border-slate-200"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 w-full md:w-auto scrollbar-hide">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full h-8 text-[10px] font-bold uppercase tracking-wider ${
                selectedCategory === cat
                  ? "bg-slate-900 border-slate-900"
                  : "bg-white text-slate-500"
              }`}
            >
              {cat === "all" ? "Tất cả" : cat}
            </Button>
          ))}
        </div>
      </div>

      {filteredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredTemplates.map((template) => (
            <Card
              key={template.id}
              className="group border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden bg-white"
            >
              <CardContent className="p-0">
                <div className="p-5 h-full flex flex-col">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform duration-300 shadow-sm border border-white">
                    <FileText className="w-6 h-6" />
                  </div>

                  <Badge
                    variant="outline"
                    className="w-fit text-[10px] py-0 px-2 h-4 mb-2 uppercase tracking-tighter text-slate-400"
                  >
                    {template.category}
                  </Badge>

                  <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 mb-2">
                    {template.name}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 h-8">
                    {template.description ||
                      `Mẫu biểu ${template.name} sử dụng cho quy trình ${template.category}.`}
                  </p>

                  <div className="mt-auto pt-4 border-t border-slate-50 flex justify-between items-center">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                      {template.field_definitions?.length || 0} trường
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleUseTemplate(template)}
                      className="rounded-xl h-8 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border-none shadow-none text-xs font-bold"
                    >
                      Sử dụng mẫu
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center text-slate-400 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="text-sm font-medium">
            Không tìm thấy mẫu tài liệu nào khớp với tìm kiếm.
          </p>
        </div>
      )}

      {activeTemplate && (
        <TemplateSelectorDialog
          open={isSelectorOpen}
          onOpenChange={setIsSelectorOpen}
          initialData={{}} // Could pass default user data here
          contextTag={activeTemplate.category}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  );
}
