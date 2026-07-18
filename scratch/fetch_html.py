import urllib.request

url = "https://friendly-report-whisperer.lovable.app"
headers = {'User-Agent': 'Mozilla/5.0'}
req = urllib.request.Request(url, headers=headers)

try:
    with urllib.request.urlopen(req) as response:
        html = response.read().decode('utf-8')
        with open("scratch/lovable_page_raw.html", "w", encoding="utf-8") as f:
            f.write(html)
        print("Fetched successfully! Length:", len(html))
except Exception as e:
    print("Error:", e)
