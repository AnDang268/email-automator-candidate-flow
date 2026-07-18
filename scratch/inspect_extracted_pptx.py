import re

with open("scratch/pptx_extracted.js", "r", encoding="utf-8") as f:
    code = f.read()

# Let's clean the minified JS or look for sections
# Let's print the first 8000 characters which contains the slide builder logic
print("=== FIRST 12000 CHARACTERS OF PPTX FUNCTION ===")
print(code[:12000])
