import re

filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
with open(filepath, "r", encoding="utf-8") as f:
    code = f.read(600000) # Read only first 600KB which is usually user code

# Find all occurrences of pdf, pptx, jspdf, pptxgen
matches = [m.start() for m in re.finditer(r'(pdf|pptx|jspdf|pptxgen|export|download)', code, re.IGNORECASE)]

print("Found matches in first 600KB:", len(matches))
for idx, pos in enumerate(matches[:20]):
    start = max(0, pos - 150)
    end = min(len(code), pos + 300)
    print(f"Match {idx+1} at index {pos}:")
    print(code[start:end])
    print("=" * 80)
