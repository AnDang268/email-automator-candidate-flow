import os
import zipfile

path = r"d:\Document\SOURCE\email-automator-candidate-flow\docs\archive\skills\bsc-tv-dashboard.skill"
out_dir = r"d:\Document\SOURCE\email-automator-candidate-flow\docs\archive\skills\extracted"

os.makedirs(out_dir, exist_ok=True)
with zipfile.ZipFile(path, "r") as z:
    z.extractall(out_dir)
print("Extracted successfully to:", out_dir)
