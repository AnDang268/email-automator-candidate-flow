import re

filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
with open(filepath, "r", encoding="utf-8") as f:
    f.seek(0, 2)
    size = f.tell()
    # Read the last 100,000 characters
    f.seek(max(0, size - 150000))
    code = f.read()

# Find instances of pdf, pptx, jspdf, pptxgen
matches = [m.start() for m in re.finditer(r'(pdf|pptx|jspdf|pptxgen|export|download)', code, re.IGNORECASE)]

print("Found matches in last 150KB:", len(matches))
for idx, pos in enumerate(matches[:20]):
    start = max(0, pos - 150)
    end = min(len(code), pos + 300)
    print(f"Match {idx+1} at index {pos}:")
    print(code[start:end])
    print("=" * 80)
