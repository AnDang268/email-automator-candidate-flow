with open("scratch/lovable_styles.css", "r", encoding="utf-8") as f:
    css = f.read()

import re

# Let's search for variables like --color-primary, --color-gold, etc.
matches = re.findall(r'--color-[a-zA-Z0-9_-]+:\s*[^;]+;', css)
print("=== --color- Variables ===")
for m in sorted(list(set(matches))):
    print(m)
