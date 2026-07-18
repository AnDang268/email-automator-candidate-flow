import re

filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
with open(filepath, "r", encoding="utf-8") as f:
    code = f.read()

# Let's search for "async function GK" or "const GK" or "function GK"
# Since the code is minified, it might be "async function GK(" or "let GK=" or "var GK=" or similar.
# Let's search for "GK(" or "GK ="
for name in ["GK", "_Y"]:
    matches = [m.start() for m in re.finditer(name, code)]
    print(f"=== {name} Matches ({len(matches)}) ===")
    for idx, pos in enumerate(matches[:5]):
        start = max(0, pos - 500)
        end = min(len(code), pos + 1000)
        print(f" Occurrence {idx+1} at index {pos}:")
        print(code[start:end])
        print("-" * 60)
