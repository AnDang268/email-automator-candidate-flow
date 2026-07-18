import os

filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
size = os.path.getsize(filepath)
print("File size:", size)

with open(filepath, "r", encoding="utf-8") as f:
    # Read the first 1000 characters and the last 1000 characters
    f.seek(0)
    start = f.read(1000)
    f.seek(max(0, size - 2000))
    end = f.read(2000)

print("START:")
print(start)
print("\nEND:")
print(end)
