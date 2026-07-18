import re

filepath = "scratch/lovable_assets/index-Dn-yNvuf.js"
with open(filepath, "r", encoding="utf-8") as f:
    code = f.read()

# Search for function containing pptx or pdf export
# Let's search for "exportTo" or "download" or similar function definitions
matches = [m.start() for m in re.finditer(r'(exportToPdf|exportToPptx|handlePdfExport|handlePptxExport|downloadPdf|downloadPptx|exportPdf|exportPptx)', code, re.IGNORECASE)]

print("Found matches:", len(matches))
for idx, pos in enumerate(matches):
    start = max(0, pos - 500)
    end = min(len(code), pos + 1500)
    print(f"Match {idx+1} at index {pos}:")
    print(code[start:end])
    print("=" * 80)
