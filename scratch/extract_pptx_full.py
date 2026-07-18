filepath = "scratch/lovable_assets/routes-CwQgYSmz.js"
with open(filepath, "r", encoding="utf-8") as f:
    code = f.read()

# Let's find the _Y function definition start index
start_idx = code.find("async function _Y")
if start_idx != -1:
    # Print the next 15000 characters from start_idx which should cover the function
    print(code[start_idx:start_idx + 15000])
else:
    print("Not found!")
