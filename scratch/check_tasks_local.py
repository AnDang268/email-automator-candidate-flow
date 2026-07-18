import os
import urllib.request
import json

env_data = {}
if os.path.exists(".env"):
    with open(".env", "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                env_data[key.strip()] = val.strip().strip('"').strip("'")

sb_url = env_data.get("SUPABASE_URL") or env_data.get("VITE_SUPABASE_URL")
sb_key = env_data.get("SUPABASE_SERVICE_ROLE_KEY") or env_data.get("SUPABASE_ANON_KEY") or env_data.get("VITE_SUPABASE_ANON_KEY")

if sb_url and sb_key:
    headers = {
        "apikey": sb_key,
        "Authorization": f"Bearer {sb_key}"
    }
    
    # Query reports
    req = urllib.request.Request(f"{sb_url}/rest/v1/bod_quarterly_reports?select=id,quarter,year,department_id", headers=headers)
    try:
        with urllib.request.urlopen(req) as response:
            reports = json.loads(response.read().decode('utf-8'))
            print("Quarterly Reports:")
            rep_map = {}
            for r in reports:
                rep_map[r['id']] = f"Dept: {r['department_id']}, Year: {r['year']}, Q{r['quarter']}"
                print(f"- ID: {r['id']} ({rep_map[r['id']]})")
            
            # Query tasks
            req_tasks = urllib.request.Request(f"{sb_url}/rest/v1/bod_quarterly_tasks?select=id,report_id,title,progress", headers=headers)
            with urllib.request.urlopen(req_tasks) as response_tasks:
                tasks = json.loads(response_tasks.read().decode('utf-8'))
                print("\nTasks in database:")
                for t in tasks:
                    rep_desc = rep_map.get(t['report_id'], "Unknown Report")
                    print(f"- Task: {t['title']}, Progress: {t['progress']}%, Report: {rep_desc}, ID: {t['id']}")
    except Exception as e:
        print("Error fetching data:", e)
else:
    print("Credentials not found.")
