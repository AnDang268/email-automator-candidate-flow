with open("scratch/diff.txt", "r", encoding="utf-16") as f:
    diff_content = f.read()

print(diff_content[:1500])
print("...")
print(diff_content[-1500:])
