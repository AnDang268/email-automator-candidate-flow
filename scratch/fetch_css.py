import re
import urllib.request
import os

with open("scratch/lovable_page_raw.html", "r", encoding="utf-8") as f:
    html = f.read()

# Find all script urls
urls = re.findall(r'href="(/assets/index-[a-zA-Z0-9_\-]+\.js)"', html)
urls += re.findall(r'src="(/assets/index-[a-zA-Z0-9_\-]+\.js)"', html)
urls += re.findall(r'href="(/assets/routes-[a-zA-Z0-9_\-]+\.js)"', html)
urls += re.findall(r'src="(/assets/routes-[a-zA-Z0-9_\-]+\.js)"', html)

# Remove duplicates
urls = list(set(urls))
print("Found js urls:", urls)

base_url = "https://friendly-report-whisperer.lovable.app"
for u in urls:
    full_url = base_url + u
    req = urllib.request.Request(full_url, headers={'User-Agent': 'Mozilla/5.0'})
    print("Fetching", full_url)
    try:
        with urllib.request.urlopen(req) as res:
            content = res.read().decode('utf-8')
            filename = os.path.basename(u)
            os.makedirs("scratch/lovable_assets", exist_ok=True)
            with open(os.path.join("scratch/lovable_assets", filename), "w", encoding="utf-8") as out:
                out.write(content)
            print("Saved", filename)
    except Exception as e:
        print("Error fetching", full_url, e)
