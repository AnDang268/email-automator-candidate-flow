
import os
import shutil

file_path = r'd:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx'
temp_path = r'd:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx.tmp'

print(f"Reading {file_path}...")
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Check if the bad string exists
bad_string = '</div >'
if bad_string in content:
    print(f"Found '{bad_string}'. Replacing...")
    new_content = content.replace(bad_string, '</div>')
    
    # Write to new file
    print(f"Writing to {temp_path}...")
    with open(temp_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    # Force close everything
    
    # Replace original
    print("Replacing original file...")
    try:
        os.remove(file_path)
        os.rename(temp_path, file_path)
        print("Success: File replaced atomically.")
    except Exception as e:
        print(f"Error replacing file: {e}")
        # Try to clean up
        if os.path.exists(temp_path):
            os.remove(temp_path)
else:
    print(f"'{bad_string}' NOT found in file content. Content around line 1324:")
    lines = content.splitlines()
    if len(lines) > 1324:
        print(lines[1323]) # 0-indexed
