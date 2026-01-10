
import os

file_path = r'd:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

start_idx = -1
end_idx = -1
component_end_idx = -1

for i, line in enumerate(lines):
    if 'function renderFilters(' in line:
        start_idx = i
    if '// End of renderTable' in line:
        end_idx = i
    if '// End of BulkQrPrintingPage' in line:
        component_end_idx = i

if start_idx != -1 and end_idx != -1:
    print(f"Found block: {start_idx} to {end_idx}")
    
    # Extract block
    block_lines = lines[start_idx : end_idx+1]
    
    # Construct new lines:
    # Everything before start_idx
    # Everything after end_idx (which includes component closing brace)
    new_lines = lines[:start_idx] + lines[end_idx+1:]
    
    # Verify the component closing brace is roughly where we expect
    # It should be the first line of the 'after' section or close to it.
    
    # Append block to the end of file
    new_lines.append('\n\n')
    new_lines.extend(block_lines)
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)
    print("Refactor complete.")
else:
    print("Markers not found.")
    print(f"Start: {start_idx}, End: {end_idx}, CompEnd: {component_end_idx}")
