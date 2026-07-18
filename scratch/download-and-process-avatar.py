import os
import urllib.request
from PIL import Image

def download_and_process():
    url = "https://kienthanhtin.com/wp-content/uploads/2026/06/cropped-Asset-6logo-avatar.png"
    square_path = os.path.join('public', 'logo-ktt-square.png')
    banner_path = os.path.join('public', 'logo-ktt-og.png')
    
    print(f"📥 Downloading avatar logo from {url}...")
    try:
        # User-agent header to bypass simple bot blockers
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.0.0 Safari/537.36'}
        )
        with urllib.request.urlopen(req) as response:
            with open(square_path, 'wb') as out_file:
                out_file.write(response.read())
        print(f"✅ Downloaded and saved square logo to {square_path}")
    except Exception as e:
        print(f"❌ Failed to download: {e}")
        return

    # Load the downloaded square avatar
    img = Image.open(square_path)
    print(f"ℹ️ Avatar Dimensions: {img.size}, Mode: {img.mode}")
    
    # Standard 1.91:1 Open Graph banner (1200x630) with white background
    banner_w, banner_h = 1200, 630
    banner_bg = Image.new('RGBA', (banner_w, banner_h), (255, 255, 255, 255))
    
    # Calculate scale to fit the square logo inside the banner (say max height of 500px)
    max_h = 450
    w, h = img.size
    ratio = max_h / h
    new_size = (int(w * ratio), int(h * ratio))
    
    print(f"🔄 Resizing logo for OG banner to: {new_size}...")
    resized_img = img.resize(new_size, Image.Resampling.LANCZOS)
    
    # Center on banner
    offset = ((banner_w - new_size[0]) // 2, (banner_h - new_size[1]) // 2)
    banner_bg.paste(resized_img, offset, resized_img if resized_img.mode == 'RGBA' else None)
    
    # Save as banner png
    banner_bg.convert('RGB').save(banner_path, 'PNG')
    print(f"✅ Created banner preview logo at {banner_path}")

if __name__ == '__main__':
    download_and_process()
