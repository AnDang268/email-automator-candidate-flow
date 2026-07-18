with open("scratch/pptx_extracted.js", "r", encoding="utf-8") as f:
    code = f.read()

# Let's search for slide variables: let n = t.addSlide(), let r = t.addSlide(), etc.
# Or look at how many times t.addSlide() is called and extract each chunk.
import re
slides = [m.start() for m in re.finditer(r'addSlide\(\)', code)]
print("Found", len(slides), "slides")
for i, s_pos in enumerate(slides):
    end_pos = slides[i+1] if i+1 < len(slides) else len(code)
    print(f"\n--- Slide {i+1} code snippet ---")
    print(code[s_pos:s_pos + 1200])
    print("-" * 50)
