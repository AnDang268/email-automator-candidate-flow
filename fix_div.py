
import os

file_path = r'd:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

if '</div >' in content:
    print("Found broken tag. Fixing...")
    content = content.replace('</div >', '</div>')
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
else:
    print("Broken tag not found.")
