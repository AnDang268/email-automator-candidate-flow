import re

filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
with open(filepath, "r", encoding="utf-8") as f:
    code = f.read()

# Let's search for "async function GK" or "const GK" or "function GK"
matches = [m.start() for m in re.finditer(r'async function GK|function GK', code)]
print(f"=== GK Matches ({len(matches)}) ===")
for idx, pos in enumerate(matches):
    start = max(0, pos - 200)
    end = min(len(code), pos + 1800)
    print(f" Occurrence {idx+1} at index {pos}:")
    print(code[start:end])
    print("-" * 60)
