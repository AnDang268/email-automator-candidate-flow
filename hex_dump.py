
import os

file_path = r'd:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx'

with open(file_path, 'rb') as f:
    f.seek(0, os.SEEK_END)
    size = f.tell()
    f.seek(max(0, size - 500))
    tail = f.read()

print(f"File size: {size}")
print("Tail (last 500 bytes) raw:")
print(tail)
print("-" * 20)
print("Tail hex:")
print(tail.hex())
