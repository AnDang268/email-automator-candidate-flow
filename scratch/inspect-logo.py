import os
from PIL import Image

def process_logo():
    logo_path = os.path.join('public', 'logo-ktt-do.png')
    
    if not os.path.exists(logo_path):
        print(f"❌ Logo not found at {logo_path}")
        return
        
    print(f"📖 Loading logo from {logo_path}...")
    img = Image.open(logo_path)
    print(f"ℹ️ Original Dimensions: {img.size}, Mode: {img.mode}")
    
    # Create a square image (e.g. 500x500) with a white background
    square_size = 500
    square_bg = Image.new('RGBA', (square_size, square_size), (255, 255, 255, 255))
    
    # Calculate scale to fit the logo inside the square with plenty of padding
    # Let's say max width should be 80% of square size (400px)
    max_w = int(square_size * 0.8)
    max_h = int(square_size * 0.8)
    
    # Resize keeping aspect ratio
    w, h = img.size
    ratio = min(max_w / w, max_h / h)
    new_size = (int(w * ratio), int(h * ratio))
    
    print(f"🔄 Resizing logo to: {new_size}...")
    resized_img = img.resize(new_size, Image.Resampling.LANCZOS)
    
    # Center the logo on the background
    offset = ((square_size - new_size[0]) // 2, (square_size - new_size[1]) // 2)
    square_bg.paste(resized_img, offset, resized_img if resized_img.mode == 'RGBA' else None)
    
    # Save as square png
    out_square_path = os.path.join('public', 'logo-ktt-square.png')
    square_bg.convert('RGB').save(out_square_path, 'PNG')
    print(f"✅ Created square preview logo at {out_square_path}")
    
    # Also create a standard 1.91:1 Open Graph banner (1200x630) with white background
    banner_w, banner_h = 1200, 630
    banner_bg = Image.new('RGBA', (banner_w, banner_h), (255, 255, 255, 255))
    
    # Calculate scale to fit the logo inside the banner (say 70% width or 70% height)
    max_banner_w = int(banner_w * 0.65)
    max_banner_h = int(banner_h * 0.65)
    
    ratio_banner = min(max_banner_w / w, max_banner_h / h)
    new_banner_size = (int(w * ratio_banner), int(h * ratio_banner))
    
    print(f"🔄 Resizing logo for banner to: {new_banner_size}...")
    resized_banner_img = img.resize(new_banner_size, Image.Resampling.LANCZOS)
    
    # Center on banner
    offset_banner = ((banner_w - new_banner_size[0]) // 2, (banner_h - new_banner_size[1]) // 2)
    banner_bg.paste(resized_banner_img, offset_banner, resized_banner_img if resized_banner_img.mode == 'RGBA' else None)
    
    # Save as banner png
    out_banner_path = os.path.join('public', 'logo-ktt-og.png')
    banner_bg.convert('RGB').save(out_banner_path, 'PNG')
    print(f"✅ Created banner preview logo at {out_banner_path}")

if __name__ == '__main__':
    process_logo()
