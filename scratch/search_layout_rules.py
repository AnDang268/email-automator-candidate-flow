import os
import re

directory = "scratch/lovable_assets"
keywords = ["pdf", "pptx", "export", "download", "PPTXGenJS", "jspdf", "html2canvas"]

for filename in os.listdir(directory):
    if filename.endswith(".js"):
        filepath = os.path.join(directory, filename)
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
        print(f"--- File: {filename} (Length: {len(content)}) ---")
        
        # Search for PPTX export keyword
        for kw in keywords:
            matches = [m.start() for m in re.finditer(kw, content, re.IGNORECASE)]
            if matches:
                print(f"Keyword: {kw} - Found {len(matches)} occurrences")
                # print a snippet around the first 2 occurrences
                for idx, pos in enumerate(matches[:3]):
                    start = max(0, pos - 200)
                    end = min(len(content), pos + 300)
                    snippet = content[start:end]
                    print(f" Occurrence {idx+1} at index {pos}:")
                    print(f"  ... {snippet} ...")
                    print("-" * 40)
