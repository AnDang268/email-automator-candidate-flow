import os

# 1. Update index.html
html_path = r"d:\Document\SOURCE\email-automator-candidate-flow\index.html"
with open(html_path, "r", encoding="utf-8") as f:
    html = f.read()

old_fonts = '<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">'
new_fonts = '<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap" rel="stylesheet">'

html = html.replace(old_fonts, new_fonts)

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html)

print("Updated index.html fonts successfully!")


# 2. Update BODReport.tsx
bod_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BODReport.tsx"
with open(bod_path, "r", encoding="utf-8") as f:
    bod = f.read()

# Add DropdownMenu imports to BODReport.tsx
bod_import_addition = """import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";"""

if "components/ui/dropdown-menu" not in bod:
    bod = bod.replace(
        'import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";',
        'import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";\n' + bod_import_addition
    )

# Replace the PDF and PPTX buttons block with the single dropdown button & Trình chiếu TV button
old_buttons_block = """                  {/* Export PDF Button */}
                  <button
                    type="button"
                    onClick={() => setExportPdfTrigger(prev => prev + 1)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                  >
                    <FileText className="h-4 w-4 text-rose-500" />
                    Xuất PDF
                  </button>

                  {/* Export PPTX Button */}
                  <button
                    type="button"
                    onClick={() => setExportPptxTrigger(prev => prev + 1)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                  >
                    <Presentation className="h-4 w-4 text-orange-500" />
                    Xuất PPTX
                  </button>"""

new_buttons_block = """                  {/* Export Button Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-lg border border-input bg-surface px-3 h-10 text-sm font-medium hover:bg-muted cursor-pointer transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        Xuất báo cáo
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 bg-surface border border-border rounded-lg shadow-md p-1 z-50">
                      <DropdownMenuItem 
                        onClick={() => setExportPdfTrigger(prev => prev + 1)}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer"
                      >
                        <FileText className="h-4 w-4 text-rose-500" />
                        Xuất PDF (.pdf)
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setExportPptxTrigger(prev => prev + 1)}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-secondary cursor-pointer"
                      >
                        <Presentation className="h-4 w-4 text-orange-500" />
                        Xuất PowerPoint (.pptx)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>"""

bod = bod.replace(old_buttons_block, new_buttons_block)

with open(bod_path, "w", encoding="utf-8") as f:
    f.write(bod)

print("Updated BODReport.tsx successfully!")
