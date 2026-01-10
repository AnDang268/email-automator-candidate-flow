
path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx"

with open(path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

output = []
found_end = False
for line in lines:
    # Fix syntax error
    if "</div >" in line:
        line = line.replace("</div >", "</div>")
    
    output.append(line)
    
    if "} // End of BulkQrPrintingPage" in line:
        found_end = True
        break

if found_end:
    with open(path, 'w', encoding='utf-8') as f:
        f.writelines(output)
    print(f"Successfully truncated and fixed {path}")
else:
    print("Could not find end marker!")
