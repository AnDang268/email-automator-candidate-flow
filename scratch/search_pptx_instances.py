import re

filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
with open(filepath, "r", encoding="utf-8") as f:
    code = f.read()

# Find instances of pptx or pptxgen
matches = [m.start() for m in re.finditer(r'(\.pptx|pptxgen|pptx|powerpoint)', code, re.IGNORECASE)]

print("Found matches:", len(matches))
for idx, pos in enumerate(matches[:10]):
    start = max(0, pos - 400)
    end = min(len(code), pos + 600)
    print(f"Match {idx+1} at index {pos}:")
    print(code[start:end])
    print("=" * 80)
